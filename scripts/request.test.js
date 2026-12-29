// node --test scripts/request.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const request = require('./request.js')

const PULL = {
  number: 7,
  state: 'open',
  head: { sha: 'abc', repo: { full_name: 'quax-bot/quax-fork' } },
}

const check = (id, title, { status = 'completed', slug = 'coderabbitai' } = {}) => ({
  id,
  status,
  app: { slug },
  output: { title },
})

function fakeGithub({ pull, checks = [] }) {
  const comments = []
  const rest = {
    pulls: { get: async () => ({ data: { ...PULL, ...pull } }) },
    checks: { listForRef: async () => ({ data: { check_runs: checks } }) },
    issues: {
      createComment: async (args) => {
        comments.push(args)
        return { data: { html_url: 'https://github.com/comment' } }
      },
    },
  }
  return { github: { rest }, comments }
}

const core = { info: () => {} }

const requested = [
  ['the limit was reached', [check(1, 'Review rate limited')]],
  ['the last commit has no check', []],
  ['the limit was reached after a review', [check(2, 'Review rate limited'), check(1, 'Finished')]],
  ['only another app has finished', [check(1, 'Finished', { slug: 'other' })]],
]

for (const [when, checks] of requested) {
  test(`Should ask for a review when ${when}`, async () => {
    const { github, comments } = fakeGithub({ checks })
    await request({ github, core, pr: '7' })
    assert.deepEqual(
      comments,
      [{ owner: 'Teskann', repo: 'QuaX', issue_number: 7, body: '@coderabbitai review' }],
      'The command alone should be posted once on the pull request',
    )
  })
}

const refused = [
  ['a closed pull request', { pull: { state: 'closed' } }, /not open/],
  [
    'a pull request from another repository',
    { pull: { head: { sha: 'abc', repo: { full_name: 'someone/QuaX' } } } },
    /does not come from/,
  ],
  ['a commit already reviewed', { checks: [check(1, 'Finished')] }, /already reviewed/],
  [
    'a review in progress',
    { checks: [check(1, 'Reviewing', { status: 'in_progress' })] },
    /already reviewing/,
  ],
  ['an invalid pull request number', { pr: '7a' }, /Invalid pull request/],
]

for (const [what, { pr = '7', ...answers }, message] of refused) {
  test(`Should refuse ${what} without posting anything`, async () => {
    const { github, comments } = fakeGithub(answers)
    await assert.rejects(request({ github, core, pr }), message, `${what} should be refused`)
    assert.equal(comments.length, 0, `Nothing should be posted for ${what}`)
  })
}
