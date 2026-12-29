// The QuaX pull requests that quax-bot may write on: open ones, from its fork.

const QUAX = { owner: 'Teskann', repo: 'QuaX' }
const FORK = 'quax-bot/quax-fork'

function parseId(name, text) {
  if (!/^[1-9]\d*$/.test(text)) throw new Error(`Invalid ${name}: ${text}`)
  return Number(text)
}

function pullErrors(pull) {
  return [
    pull.state !== 'open' && `#${pull.number} is not open`,
    pull.head.repo?.full_name !== FORK && `#${pull.number} does not come from ${FORK}`,
  ].filter(Boolean)
}

function refuseIf(errors) {
  if (errors.length > 0) throw new Error(`Refused: ${errors.join('; ')}`)
}

module.exports = { QUAX, parseId, pullErrors, refuseIf }
