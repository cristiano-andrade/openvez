# Experimental consumer of the generated Ruby binding.
require "json"
require "openvez_uniffi"

Action = OpenvezUniffi::Action
TalkError = OpenvezUniffi::TalkError
ACTIONS = {
  "confirm" => Action::CONFIRM,
  "correct" => Action::CORRECT,
  "resume" => Action::RESUME,
  "play" => Action::PLAY,
  "reset" => Action::RESET
}.freeze
ERRORS = {
  TalkError::UnknownMessage => "unknown_message",
  TalkError::InvalidTransition => "invalid_transition"
}.freeze

def describe(state)
  prefix = state.paused ? "paused:" : ""
  phase = state.phase
  return prefix + "choosing" if phase.choosing?
  return prefix + "reviewing:" + phase.id if phase.reviewing?
  return prefix + "showing:" + phase.id if phase.showing?

  raise "Unknown phase"
end

def action_for(step)
  event = step.fetch("event")
  return Action::SELECT.new(id: step.fetch("id")) if event == "select"
  raise "Unexpected ID" if step.key?("id")

  ACTIONS.fetch(event).new
end

def replay(session, step)
  previous = session.state
  begin
    update = session.dispatch(action_for(step))
  rescue TalkError::UnknownMessage, TalkError::InvalidTransition => error
    raise "Unexpected error" unless ERRORS.fetch(error.class) == step["error"]
    raise "Rejected event changed the turn" unless session.state == previous && !step.key?("effect")
  else
    raise "Expected rejection" if step.key?("error")
    raise "Snapshot differs" unless update.state == session.state

    speech = update.local_speech_id
    effect = "request_local_speech:" + speech if speech
    raise "Unexpected speech outcome" unless effect == step["effect"]
  end
  raise "Unexpected state" unless describe(session.state) == step.fetch("state")
end

def check_isolation(talk)
  first = talk.start_session
  first.dispatch(Action::SELECT.new(id: "no"))
  paused = first.dispatch(Action::SELECT.new(id: "more_time")).state
  other = talk.start_session
  raise "Shared selection" unless other.state.phase.choosing?

  other.dispatch(Action::SELECT.new(id: "water"))
  other.dispatch(Action::RESET.new)
  ["", " água", "water\u2003"].each do |key|
    first.dispatch(Action::SELECT.new(id: key))
    raise "Invalid ID accepted"
  rescue TalkError::InvalidId
    raise "Lost paused choice" unless first.state == paused
  end
  resumed = first.dispatch(Action::RESUME.new)
  raise "Wrong selection" unless describe(resumed.state) == "reviewing:no"
end

traces = JSON.parse(File.read(ARGV.fetch(0), encoding: "UTF-8"))
talk = OpenvezUniffi::Talk.new
pt = talk.board(nil)
en = talk.board("en")
raise "Wrong board" unless pt.id == traces.fetch("board") && pt.id == en.id
raise "Wrong language" unless pt.locale == "pt-BR" && en.locale == "en"
raise "Card IDs differ" unless pt.cards.map(&:id) == en.cards.map(&:id)
raise "Wrong translation" unless pt.cards.find { |c| c.id == "water" }.text == "Quero beber água."
raise "Wrong translation" unless en.cards.find { |c| c.id == "water" }.text == "I want to drink water."
raise "Wrong translation" unless pt.quick_replies.find { |c| c.id == "no" }.label == "Não"

count = 0
traces.fetch("cases").each do |conversation|
  session = talk.start_session
  raise "Unexpected initial state" unless describe(session.state) == traces.fetch("initial")
  raise "Empty conversation" if conversation.fetch("steps").empty?

  conversation.fetch("steps").each do |step|
    replay(session, step)
    count += 1
  end
end
raise "Empty fixture" if count.zero?

check_isolation(talk)
puts "Experimental Ruby passed #{traces['cases'].size} conversations, #{count} steps and session checks."
