# QuaX Issues Manager

Lets a Claude routine triage the issues of [QuaX](https://github.com/Teskann/QuaX) as `quax-bot`,
an account with no write access to QuaX. The routine's GitHub proxy only works on repositories it
can write to, so it works here and these workflows reach QuaX for it:

- `read_issues.yml` publishes the QuaX issues, open and closed, as an artifact of its run;
- `post_answers.yml` posts the routine's answers (`answers.schema.json`) on QuaX as `quax-bot`.
  Labels and closing go with a comment as a `quax-triage` block, which `triage_apply.yml` in QuaX
  validates and applies.

Three more workflows serve the sessions that open pull requests on QuaX, to discuss the review of
CodeRabbit:

- `read_review.yml` publishes a pull request, its reviews, comments and CodeRabbit checks as the
  `review` artifact of its run. Against prompt injection, it only exports what teskann, CodeRabbit
  and `quax-bot` wrote;
- `reply_review.yml` replies as `quax-bot` to a review comment of CodeRabbit, only on an open pull
  request from `quax-bot/quax-fork`. `comment` is the id of the comment that starts the thread;
- `request_review.yml` posts `@coderabbitai review` as `quax-bot` on such a pull request, when the
  limit was reached or the reviews are paused. It refuses if the last commit is already reviewed.

```bash
gh workflow run read_review.yml -R quax-bot/quax-issues-manager --ref master -f pr=123
gh workflow run reply_review.yml -R quax-bot/quax-issues-manager --ref master \
  -f pr=123 -f comment=456 -f body="@coderabbitai My reply"
gh workflow run request_review.yml -R quax-bot/quax-issues-manager --ref master -f pr=123
```

## Tests

With QuaX cloned in `quax/`:

```bash
node --test scripts/post.test.js scripts/reply.test.js scripts/request.test.js
```
