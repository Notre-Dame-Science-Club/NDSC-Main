// "What is this form for?" — one setting on a form graph's ROOT node
// (behavior.flow_mode) that decides how every public page talks about it.
//
//   registration  (default)  people sign up for an event: "Register", "segments",
//                            one registration per person per end-form.
//   submission               people send in work (articles, photos, forms…):
//                            "Submit", unlimited entries per person, no "segment" talk.
//
// It is NOT a separate system. The form builder, slots, files, emails and the Excel
// export are shared; this only switches (a) the wording, via VOCAB below, and (b) the
// rule that, in submission mode, every end-form accepts unlimited entries without
// having to tick "Allow multiple entries" on each node.
//
// Everything that reads the mode goes through flowModeOf(), so a new mode only needs
// a new entry here.

export type FlowMode = 'registration' | 'submission'

export const FLOW_MODES: { value: FlowMode; label: string; help: string }[] = [
  { value: 'registration', label: 'Registration', help: 'People sign up for an event. One registration per person per end-form.' },
  { value: 'submission', label: 'Submissions', help: 'People send in their work (articles, photos, answers…) as many times as they like.' },
]

/** Read the mode from a ROOT node's behavior. Anything unknown means "registration". */
export function flowModeOf(rootBehavior: any): FlowMode {
  return rootBehavior?.flow_mode === 'submission' ? 'submission' : 'registration'
}

type Vocab = {
  /** Banner on the public activity page when the form is open. */
  openTitle: string
  openButton: string
  /** Banner once the visitor has already finished the form at least once. */
  doneTitle: (count: number | null) => string
  anotherButton: string
  dashboardButton: string
  /** Final screen of the form runner. */
  finishTitle: string
  finishText: string
  finishDashboardButton: string
  /** Login gate in front of the form. */
  loginTitle: string
  loginText: string
  loginButton: string
  /** Dashboard card listing the visitor's own entries. */
  listTitle: string
  listCurrent: string
  listItemFallback: string
  /** Server messages when the window is closed. */
  closedNoun: string
}

export const VOCAB: Record<FlowMode, Vocab> = {
  registration: {
    openTitle: 'Registration is open',
    openButton: 'Register Now →',
    doneTitle: () => "You're already registered for this event",
    anotherButton: 'Register for another segment →',
    dashboardButton: 'Open My Dashboard →',
    finishTitle: "You're all set!",
    finishText: 'Your registration has been submitted.',
    finishDashboardButton: 'Open my dashboard',
    loginTitle: 'Log in to register',
    loginText: "You'll need a website account to register for this event — it's how we tie your registration to your dashboard.",
    loginButton: 'Log in to register',
    listTitle: 'Your registrations for this event',
    listCurrent: "you're viewing this one",
    listItemFallback: 'Registration',
    closedNoun: 'Registration',
  },
  submission: {
    openTitle: 'Submissions are open',
    openButton: 'Submit your entry →',
    doneTitle: n => (n && n > 1 ? `Thank you — you've sent ${n} entries` : "Thank you — we've received your submission"),
    anotherButton: 'Submit another entry →',
    dashboardButton: 'View my submissions →',
    finishTitle: 'Thank you!',
    finishText: 'Your submission has been received.',
    finishDashboardButton: 'View my submissions',
    loginTitle: 'Log in to submit',
    loginText: "You'll need a website account to send in your work — it's how we keep all your submissions together.",
    loginButton: 'Log in to submit',
    listTitle: 'Your submissions',
    listCurrent: "you're viewing this one",
    listItemFallback: 'Submission',
    closedNoun: 'Submissions',
  },
}
