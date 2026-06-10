import assert from 'assert'
import { renderWorkspaceToolbarState, workspaceToolbarIcon } from '../src/ui/workspaceToolbar'

const emptyIcon = workspaceToolbarIcon('workspace-empty', 'Empty Workspace', '#123456', true, 0)
assert.strictEqual(emptyIcon.includes('data-workspace-id="workspace-empty"'), true)
assert.strictEqual(emptyIcon.includes('is-empty'), true)
assert.strictEqual(emptyIcon.includes('Empty'), true)

const populatedIcon = workspaceToolbarIcon('workspace-populated', 'Populated Workspace', '#654321', false, 2)
assert.strictEqual(populatedIcon.includes('data-workspace-id="workspace-populated"'), true)
assert.strictEqual(populatedIcon.includes('is-empty'), false)
assert.strictEqual(populatedIcon.includes('Empty'), false)

function runRendererTest (): void {
  const previousDocument = (global as any).document
  const fakeDocument = new FakeDocument()
  ;(global as any).document = fakeDocument

  try {
    const switchedWorkspaces: string[] = []
    assert.strictEqual(renderWorkspaceToolbarState([
      fakeView('workspace-a', 'Workspace A', '#111111', true, 0),
    ], { switchWorkspace: workspaceId => switchedWorkspaces.push(workspaceId) }), true)

    const host = fakeDocument.findByClass('space-manager-toolbar-host')!
    assert.strictEqual(fakeDocument.toolbarGroup.firstChild, host)
    assert.strictEqual(host.children.length, 1)
    assert.strictEqual(host.children[0].dataset.workspaceId, 'workspace-a')
    assert.strictEqual(host.children[0].innerHTML.includes('Empty'), true)

    assert.strictEqual(renderWorkspaceToolbarState([
      fakeView('workspace-a', 'Renamed A', '#222222', false, 1),
      fakeView('workspace-b', 'Workspace B', '#333333', true, 0),
    ], { switchWorkspace: workspaceId => switchedWorkspaces.push(workspaceId) }), true)
    assert.strictEqual(host.children.length, 2)
    assert.strictEqual(host.children[0].innerHTML.includes('Renamed A'), true)
    assert.strictEqual(host.children[0].innerHTML.includes('Empty'), false)
    assert.strictEqual(host.children[1].innerHTML.includes('Workspace B'), true)

    host.children[1].click()
    assert.deepStrictEqual(switchedWorkspaces, ['workspace-b'])

    renderWorkspaceToolbarState([
      fakeView('workspace-b', 'Workspace B', '#333333', true, 0),
    ], { switchWorkspace: workspaceId => switchedWorkspaces.push(workspaceId) })
    assert.strictEqual(host.children.length, 1)
    assert.strictEqual(host.children[0].dataset.workspaceId, 'workspace-b')
  } finally {
    ;(global as any).document = previousDocument
  }
}

function fakeView (id: string, name: string, color: string, active: boolean, tabCount: number): any {
  return {
    workspace: { id, name, color },
    active,
    tabs: Array.from({ length: tabCount }, (_, index) => ({ id: String(index), title: `Tab ${index}`, color })),
  }
}

class FakeDocument {
  toolbarGroup = new FakeElement('div')

  querySelector (selector: string): FakeElement|null {
    if (selector === '.space-manager-toolbar-host') {
      return this.findByClass('space-manager-toolbar-host')
    }
    if (selector === 'app-root > .content > .tab-bar > .tabs + .btn-group.background') {
      return this.toolbarGroup
    }
    return null
  }

  createElement (tagName: string): FakeElement {
    return new FakeElement(tagName)
  }

  findByClass (className: string): FakeElement|null {
    return this.findByClassIn(this.toolbarGroup, className)
  }

  private findByClassIn (element: FakeElement, className: string): FakeElement|null {
    if (element.className.split(' ').includes(className)) {
      return element
    }

    for (const child of element.children) {
      const match = this.findByClassIn(child, className)
      if (match) {
        return match
      }
    }

    return null
  }
}

class FakeElement {
  children: FakeElement[] = []
  className = ''
  dataset: Record<string, string> = {}
  innerHTML = ''
  title = ''
  type = ''
  private listeners: Array<() => void> = []

  constructor (
    readonly tagName: string,
  ) {}

  get firstChild (): FakeElement|null {
    return this.children[0] || null
  }

  insertBefore (child: FakeElement, before: FakeElement|null): void {
    if (!before) {
      this.children.push(child)
      return
    }

    const index = this.children.indexOf(before)
    if (index === -1) {
      this.children.push(child)
      return
    }

    this.children.splice(index, 0, child)
  }

  replaceChildren (...children: FakeElement[]): void {
    this.children = children
  }

  addEventListener (_event: string, listener: () => void): void {
    this.listeners.push(listener)
  }

  click (): void {
    for (const listener of this.listeners) {
      listener()
    }
  }
}

runRendererTest()
console.log('workspace toolbar tests passed')
