// Replies to a review comment of CodeRabbit on QuaX as quax-bot. Run by actions/github-script with
// quax-bot's token: the inputs are only ever handled as data and sent to the REST API.

const QUAX = { owner: 'Teskann', repo: 'QuaX' }
const FORK = 'quax-bot/quax-fork'
const CODERABBIT = 'coderabbitai[bot]'
const MAX_LENGTH = 10000

function parseId(name, text) {
  if (!/^[1-9]\d*$/.test(text)) throw new Error(`Invalid ${name}: ${text}`)
  return Number(text)
}

function parseBody(body) {
  if (body.trim() === '') throw new Error('The reply is empty')
  if (body.length > MAX_LENGTH) throw new Error(`The reply is over ${MAX_LENGTH} characters`)
  return body
}

function pullErrors(pull) {
  return [
    pull.state !== 'open' && `#${pull.number} is not open`,
    pull.head.repo?.full_name !== FORK && `#${pull.number} does not come from ${FORK}`,
  ].filter(Boolean)
}

function commentErrors(comment, pull) {
  return [
    comment.user?.login !== CODERABBIT && `Comment ${comment.id} is not from CodeRabbit`,
    comment.pull_request_url !== pull.url && `Comment ${comment.id} is not on #${pull.number}`,
    comment.in_reply_to_id && `Comment ${comment.id} is a reply: use ${comment.in_reply_to_id}`,
  ].filter(Boolean)
}

module.exports = async ({ github, core, inputs }) => {
  const pull_number = parseId('pull request', inputs.pr)
  const comment_id = parseId('comment', inputs.comment)
  const body = parseBody(inputs.body)

  const { data: pull } = await github.rest.pulls.get({ ...QUAX, pull_number })
  const { data: comment } = await github.rest.pulls.getReviewComment({ ...QUAX, comment_id })
  const errors = [...pullErrors(pull), ...commentErrors(comment, pull)]
  if (errors.length > 0) throw new Error(`Refused: ${errors.join('; ')}`)

  const { data: reply } = await github.rest.pulls.createReplyForReviewComment({
    ...QUAX,
    pull_number,
    comment_id,
    body,
  })
  core.info(`Replied: ${reply.html_url}`)
}
