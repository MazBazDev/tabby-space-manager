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
    const droppedWorkspaces: string[] = []
    let canDropDraggedTab = false
    assert.strictEqual(renderWorkspaceToolbarState([
      fakeView('workspace-a', 'Workspace A', '#111111', true, 0),
    ], {
      switchWorkspace: workspaceId => switchedWorkspaces.push(workspaceId),
      moveDraggedTabToWorkspace: workspaceId => {
        droppedWorkspaces.push(workspaceId)
        return true
      },
      canDropDraggedTab: () => canDropDraggedTab,
    }), true)

    const host = fakeDocument.findByClass('space-manager-toolbar-host')!
    assert.strictEqual(fakeDocument.toolbarGroup.firstChild, host)
    assert.strictEqual(host.children.length, 1)
    assert.strictEqual(host.children[0].dataset.workspaceId, 'workspace-a')
    assert.strictEqual(host.children[0].innerHTML.includes('Empty'), true)

    assert.strictEqual(renderWorkspaceToolbarState([
      fakeView('workspace-a', 'Renamed A', '#222222', false, 1),
      fakeView('workspace-b', 'Workspace B', '#333333', true, 0),
    ], {
      switchWorkspace: workspaceId => switchedWorkspaces.push(workspaceId),
      moveDraggedTabToWorkspace: workspaceId => {
        droppedWorkspaces.push(workspaceId)
        return true
      },
      canDropDraggedTab: () => canDropDraggedTab,
    }), true)
    assert.strictEqual(host.children.length, 2)
    assert.strictEqual(host.children[0].innerHTML.includes('Renamed A'), true)
    assert.strictEqual(host.children[0].innerHTML.includes('Empty'), false)
    assert.strictEqual(host.children[1].innerHTML.includes('Workspace B'), true)

    host.children[1].click()
    assert.deepStrictEqual(switchedWorkspaces, ['workspace-b'])

    const dragoverWithoutTab = fakeDragEvent()
    host.children[1].dispatch('dragover', dragoverWithoutTab)
    assert.strictEqual(dragoverWithoutTab.defaultPrevented, false)

    canDropDraggedTab = true
    renderWorkspaceToolbarState([
      fakeView('workspace-a', 'Renamed A', '#222222', false, 1),
      fakeView('workspace-b', 'Workspace B', '#333333', true, 0),
    ], {
      switchWorkspace: workspaceId => switchedWorkspaces.push(workspaceId),
      moveDraggedTabToWorkspace: workspaceId => {
        droppedWorkspaces.push(workspaceId)
        return true
      },
      canDropDraggedTab: () => canDropDraggedTab,
    })
    assert.strictEqual(host.children[1].className.includes('is-drop-target'), true)

    const dragoverWithTab = fakeDragEvent()
    host.children[1].dispatch('dragover', dragoverWithTab)
    assert.strictEqual(dragoverWithTab.defaultPrevented, true)
    assert.strictEqual(host.children[1].className.includes('is-drag-over'), true)

    const dropEvent = fakeDragEvent()
    host.children[1].dispatch('drop', dropEvent)
    assert.strictEqual(dropEvent.defaultPrevented, true)
    assert.deepStrictEqual(droppedWorkspaces, ['workspace-b'])

    host.children[0].dispatch('pointerup')
    assert.deepStrictEqual(droppedWorkspaces, ['workspace-b', 'workspace-a'])

    renderWorkspaceToolbarState([
      fakeView('workspace-b', 'Workspace B', '#333333', true, 0),
    ], { switchWorkspace: workspaceId => switchedWorkspaces.push(workspaceId) })
    assert.strictEqual(host.children.length, 1)
    assert.strictEqual(host.children[0].dataset.workspaceId, 'workspace-b')
  } finally {
    ;(global as any).document = previousDocument
  }
}

function fakeDragEvent (): any {
  return {
    defaultPrevented: false,
    preventDefault () {
      this.defaultPrevented = true
    },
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
  classList = new FakeClassList(this)
  private listeners: Record<string, Array<(event?: any) => void>> = {}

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

  addEventListener (event: string, listener: (event?: any) => void): void {
    this.listeners[event] = [...(this.listeners[event] || []), listener]
  }

  click (): void {
    this.dispatch('click')
  }

  dispatch (event: string, payload?: any): void {
    for (const listener of this.listeners[event] || []) {
      listener(payload)
    }
  }
}

class FakeClassList {
  constructor (
    private element: FakeElement,
  ) {}

  toggle (className: string, force?: boolean): void {
    const classNames = this.element.className.split(' ').filter(Boolean)
    const hasClass = classNames.includes(className)
    const shouldHaveClass = force ?? !hasClass

    if (shouldHaveClass && !hasClass) {
      classNames.push(className)
    }
    if (!shouldHaveClass && hasClass) {
      classNames.splice(classNames.indexOf(className), 1)
    }

    this.element.className = classNames.join(' ')
  }
}

runRendererTest()
console.log('workspace toolbar tests passed')
