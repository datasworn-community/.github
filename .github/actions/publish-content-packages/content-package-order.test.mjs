import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sortByInternalDependencies } from './content-package-order.mjs'

function names(...manifests) {
  return sortByInternalDependencies(manifests.map((manifest) => ({ manifest }))).map(
    (contentPackage) => contentPackage.manifest.name
  )
}

test('dependencies are ordered before the packages that need them', () => {
  assert.deepEqual(
    names({ name: 'delve', dependencies: { classic: '^0.4.0' } }, { name: 'classic' }),
    ['classic', 'delve']
  )
})

test('a ruleset can list its own expansion as an optional peer', () => {
  assert.deepEqual(
    names(
      {
        name: 'classic',
        peerDependencies: { delve: '^0.4.0' },
        peerDependenciesMeta: { delve: { optional: true } }
      },
      { name: 'delve', dependencies: { classic: '^0.4.0' } }
    ),
    ['classic', 'delve']
  )
})

test('required peers still count towards the order', () => {
  assert.deepEqual(
    names({ name: 'delve', peerDependencies: { classic: '^0.4.0' } }, { name: 'classic' }),
    ['classic', 'delve']
  )
})

test('a cycle of required dependencies is an error', () => {
  assert.throws(
    () =>
      names(
        { name: 'classic', dependencies: { delve: '^0.4.0' } },
        { name: 'delve', dependencies: { classic: '^0.4.0' } }
      ),
    /Cycle detected/
  )
})
