// Asks CodeRabbit to review a QuaX pull request, as quax-bot, when no review comes by itself: the
// limit was reached or the reviews are paused. Run by actions/github-script with quax-bot's token.

const { QUAX, parseId, pullErrors, refuseIf } = require('./pull.js')

// CodeRabbit does not recognise the command with any other text on its line
const COMMAND = '@coderabbitai review'

const latest = (checks) =>
  checks
    .filter((check) => check.app?.slug === 'coderabbitai')
    .reduce((last, check) => (last && last.id > check.id ? last : check), undefined)

function checkErrors(check) {
  if (!check) return []
  return [
    check.status !== 'completed' && 'CodeRabbit is already reviewing the last commit',
    check.output?.title === 'Finished' && 'CodeRabbit already reviewed the last commit',
  ].filter(Boolean)
}

module.exports = async ({ github, core, pr }) => {
  const pull_number = parseId('pull request', pr)
  const { data: pull } = await github.rest.pulls.get({ ...QUAX, pull_number })
  const { data } = await github.rest.checks.listForRef({
    ...QUAX,
    ref: pull.head.sha,
    check_name: 'CodeRabbit',
  })
  refuseIf([...pullErrors(pull), ...checkErrors(latest(data.check_runs))])

  const { data: comment } = await github.rest.issues.createComment({
    ...QUAX,
    issue_number: pull_number,
    body: COMMAND,
  })
  core.info(`Requested: ${comment.html_url}`)
}
