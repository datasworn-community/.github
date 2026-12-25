export function sortByInternalDependencies(packages) {
  const byName = new Map(packages.map((contentPackage) => [contentPackage.manifest.name, contentPackage]))
  const ordered = []
  const visiting = new Set()
  const visited = new Set()

  for (const contentPackage of packages) visit(contentPackage)
  return ordered

  function visit(contentPackage) {
    const packageName = contentPackage.manifest.name
    if (visited.has(packageName)) return
    if (visiting.has(packageName)) {
      throw new Error(`Cycle detected in content package dependencies at ${packageName}`)
    }

    visiting.add(packageName)
    for (const dependencyName of internalDependencyNames(contentPackage.manifest, byName)) {
      visit(byName.get(dependencyName))
    }
    visiting.delete(packageName)
    visited.add(packageName)
    ordered.push(contentPackage)
  }
}

function internalDependencyNames(manifest, byName) {
  const names = new Set()

  for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const dependencyName of Object.keys(manifest[field] ?? {})) {
      // A ruleset can list its own expansion as an optional peer, which would
      // otherwise form a cycle. npm doesn't need optional peers published first.
      if (field === 'peerDependencies' && isOptionalPeer(manifest, dependencyName)) continue
      if (byName.has(dependencyName)) names.add(dependencyName)
    }
  }

  return names
}

function isOptionalPeer(manifest, dependencyName) {
  return manifest.peerDependenciesMeta?.[dependencyName]?.optional === true
}
