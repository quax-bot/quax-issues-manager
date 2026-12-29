// node --test scripts/reply.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const reply = require('./reply.js')

const PULL = {
  number: 7,
  state: 'open',
  url: 'https://api.github.com/repos/Teskann/QuaX/pulls/7',
  head: { repo: { full_name: 'quax-bot/quax-fork' } },
}
const COMMENT = { id: 42, user: { login: 'coderabbitai[bot]' }, pull_request_url: PULL.url }
const INPUTS = { pr: '7', comment: '42', body: 'The null case is handled above.' }

function fakeGithub({ pull, comment }) {
  const replies = []
  const pulls = {
    get: async () => ({ data: { ...PULL, ...pull } }),
    getReviewComment: async () => ({ data: { ...COMMENT, ...comment } }),
    createReplyForReviewComment: async (args) => {
      replies.push(args)
      return { data: { html_url: 'https://github.com/reply' } }
    },
  }
  return { github: { rest: { pulls } }, replies }
}

const core = { info: () => {} }

test('Should reply in the thread of the CodeRabbit comment', async () => {
  const { github, replies } = fakeGithub({})
  await reply({ github, core, inputs: INPUTS })
  assert.deepEqual(
    replies,
    [{ owner: 'Teskann', repo: 'QuaX', pull_number: 7, comment_id: 42, body: INPUTS.body }],
    'One reply with the text as is should go to the comment on QuaX',
  )
})

const refused = [
  ['a closed pull request', { pull: { state: 'closed' } }, /not open/],
  [
    'a pull request from another repository',
    { pull: { head: { repo: { full_name: 'someone/QuaX' } } } },
    /does not come from/,
  ],
  ['a pull request whose fork is gone', { pull: { head: { repo: null } } }, /does not come from/],
  ['a comment of someone else', { comment: { user: { login: 'someone' } } }, /not from CodeRabbit/],
  [
    'a comment of another pull request',
    { comment: { pull_request_url: `${PULL.url}1` } },
    /is not on #7/,
  ],
  ['a comment inside a thread', { comment: { in_reply_to_id: 40 } }, /is a reply: use 40/],
  ['an invalid pull request number', { inputs: { pr: '7a' } }, /Invalid pull request/],
  ['an invalid comment id', { inputs: { comment: '' } }, /Invalid comment/],
  ['an empty reply', { inputs: { body: ' \n' } }, /empty/],
  ['a reply that is too long', { inputs: { body: 'a'.repeat(10001) } }, /over 10000/],
]

for (const [what, { inputs, ...answers }, message] of refused) {
  test(`Should refuse ${what} without posting anything`, async () => {
    const { github, replies } = fakeGithub(answers)
    await assert.rejects(
      reply({ github, core, inputs: { ...INPUTS, ...inputs } }),
      message,
      `${what} should be refused`,
    )
    assert.equal(replies.length, 0, `Nothing should be posted for ${what}`)
  })
}
