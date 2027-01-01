import Foundation
import OpenVezTalk

// Keep trace notation in the test client. The SDK returns typed states.
struct Traces: Decodable {
    let board, initial: String
    let cases: [Conversation]
}

struct Conversation: Decodable {
    let steps: [Step]
}

struct Step: Decodable {
    let event, state: String
    let id, effect, error: String?

    var action: Action {
        switch (event, id) {
        case ("select", let id?): return .select(id: id)
        case ("confirm", nil): return .confirm
        case ("correct", nil): return .correct
        case ("resume", nil): return .resume
        case ("play", nil): return .play
        case ("reset", nil): return .reset
        default: preconditionFailure("Invalid fixture event")
        }
    }
}

func describe(_ state: State) -> String {
    let prefix = state.paused ? "paused:" : ""
    switch state.phase {
    case .choosing: return prefix + "choosing"
    case .reviewing(let id): return prefix + "reviewing:" + id
    case .showing(let id): return prefix + "showing:" + id
    }
}

func check(_ condition: Bool, line: UInt = #line) {
    precondition(condition, "Talk check failed", line: line)
}

func replay(_ step: Step, on session: TalkSession) throws {
    let previous = try session.state()
    do {
        let update = try session.dispatch(action: step.action)
        check(step.error == nil)
        check(try session.state() == update.state)
        check(update.localSpeechId.map { "request_local_speech:" + $0 } == step.effect)
    } catch let error as TalkError {
        switch error {
        case .UnknownMessage: check(step.error == "unknown_message")
        case .InvalidTransition: check(step.error == "invalid_transition")
        default: throw error
        }
        check(try session.state() == previous && step.effect == nil)
    }
    guard try describe(session.state()) == step.state else {
        print("Unexpected state")
        exit(1)
    }
}

func checkIsolation(_ talk: Talk) throws {
    let first = talk.startSession()
    _ = try first.dispatch(action: .select(id: "no"))
    let paused = try first.dispatch(action: .select(id: "more_time")).state
    weak var released: TalkSession?
    for _ in 0..<32 {
        let other = talk.startSession()
        released = other
        check(try other.state().phase == .choosing)
        _ = try other.dispatch(action: .select(id: "water"))
        _ = try other.dispatch(action: .reset)
    }
    check(released == nil)
    for id in ["", " água", "water\u{2003}"] {
        do {
            _ = try first.dispatch(action: .select(id: id))
            preconditionFailure("Invalid ID accepted")
        } catch TalkError.InvalidId {
            check(try first.state() == paused)
        }
    }
    let resumed = try first.dispatch(action: .resume)
    check(resumed.state.phase == .reviewing(id: "no") && !resumed.state.paused)
}

let data = try Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1]))
let traces = try JSONDecoder().decode(Traces.self, from: data)
let talk = try Talk()
let pt = try talk.board(locale: nil)
let en = try talk.board(locale: "en")
check(pt.id == traces.board && pt.locale == "pt-BR" && en.locale == "en")
check(pt.cards.map(\.id) == en.cards.map(\.id))
check(pt.cards.first { $0.id == "water" }?.text == "Quero beber água.")
check(en.cards.first { $0.id == "water" }?.text == "I want to drink water.")
check(pt.quickReplies.first { $0.id == "no" }?.label == "Não")

var count = 0
for conversation in traces.cases {
    let session = talk.startSession()
    check(try describe(session.state()) == traces.initial)
    check(!conversation.steps.isEmpty)
    for step in conversation.steps {
        try replay(step, on: session)
        count += 1
    }
}
check(count > 0)
try checkIsolation(talk)
print("Swift passed \(traces.cases.count) conversations, \(count) steps and session checks.")
