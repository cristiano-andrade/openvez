import com.google.gson.Gson
import org.openvez.talk.Action
import org.openvez.talk.Phase
import org.openvez.talk.State
import org.openvez.talk.Talk
import org.openvez.talk.TalkException
import org.openvez.talk.TalkSession
import java.io.File

// Gson reads the test fixture. Only the generated bindings call Rust.
private class Traces(
    val board: String,
    val initial: String,
    val cases: List<Conversation>,
)

private class Conversation(
    val steps: List<Step>,
)

private class Step(
    val event: String,
    val id: String?,
    val state: String,
    val effect: String?,
    val error: String?,
) {
    fun action(): Action {
        if (event == "select") return Action.Select(requireNotNull(id))
        require(id == null)
        return when (event) {
            "confirm" -> Action.Confirm
            "correct" -> Action.Correct
            "resume" -> Action.Resume
            "play" -> Action.Play
            "reset" -> Action.Reset
            else -> error("Invalid fixture event")
        }
    }
}

private fun describe(state: State): String {
    val prefix = if (state.paused) "paused:" else ""
    return prefix +
        when (val phase = state.phase) {
            Phase.Choosing -> "choosing"
            is Phase.Reviewing -> "reviewing:${phase.id}"
            is Phase.Showing -> "showing:${phase.id}"
        }
}

private fun replay(
    step: Step,
    session: TalkSession,
) {
    val previous = session.state()
    try {
        val update = session.dispatch(step.action())
        check(step.error == null)
        check(session.state() == update.state)
        check(update.localSpeechId?.let { "request_local_speech:$it" } == step.effect)
    } catch (error: TalkException) {
        when (error) {
            is TalkException.UnknownMessage -> check(step.error == "unknown_message")
            is TalkException.InvalidTransition -> check(step.error == "invalid_transition")
            else -> throw error
        }
        check(session.state() == previous && step.effect == null)
    }
    check(describe(session.state()) == step.state) { "Unexpected state" }
}

private fun checkIsolation(talk: Talk) {
    talk.startSession().use { first ->
        first.dispatch(Action.Select("no"))
        val paused = first.dispatch(Action.Select("more_time")).state
        repeat(32) {
            val other = talk.startSession()
            other.use {
                check(it.state().phase == Phase.Choosing)
                it.dispatch(Action.Select("water"))
                it.dispatch(Action.Reset)
            }
            check(other.uniffiIsDestroyed)
        }
        for (id in listOf("", " água", "water\u2003")) {
            try {
                first.dispatch(Action.Select(id))
                error("Invalid ID accepted")
            } catch (error: TalkException.InvalidId) {
                check(first.state() == paused)
            }
        }
        val resumed = first.dispatch(Action.Resume)
        check(resumed.state.phase == Phase.Reviewing("no") && !resumed.state.paused)
    }
}

fun main(args: Array<String>) {
    val traces = File(args.single()).reader().use { Gson().fromJson(it, Traces::class.java) }
    Talk().use { talk ->
        val pt = talk.board(null)
        val en = talk.board("en")
        check(pt.id == traces.board && pt.locale == "pt-BR" && en.locale == "en")
        check(pt.cards.map { it.id } == en.cards.map { it.id })
        check(pt.cards.first { it.id == "water" }.text == "Quero beber água.")
        check(en.cards.first { it.id == "water" }.text == "I want to drink water.")
        check(pt.quickReplies.first { it.id == "no" }.label == "Não")

        var count = 0
        for (conversation in traces.cases) {
            talk.startSession().use { session ->
                check(describe(session.state()) == traces.initial)
                check(conversation.steps.isNotEmpty())
                for (step in conversation.steps) {
                    replay(step, session)
                    count++
                }
            }
        }
        check(count > 0)
        checkIsolation(talk)
        println("Kotlin passed ${traces.cases.size} conversations, $count steps and session checks.")
    }
}
