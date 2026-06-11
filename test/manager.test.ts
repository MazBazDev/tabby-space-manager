import assert from 'assert'
import { Subject } from 'rxjs'
import { createEmptyState, WorkspaceState } from '../src/domain/model'
import { ManagedTab, WorkspaceTabSnapshot } from '../src/tabby/ports'
import { SpaceManagerService } from '../src/tabby/spaceManager.service'

class FakeRepository {
  state = createEmptyState()
  saves = 0

  load (): WorkspaceState {
    return this.state
  }

  save (state: WorkspaceState): void {
    this.state = state
    this.saves++
  }
}

class FakeAdapter {
  tabOpenedSubject = new Subject<ManagedTab>()
  tabClosedSubject = new Subject<ManagedTab>()
  tabDragActiveSubject = new Subject<ManagedTab|null>()
  visibleTabs: ManagedTab[] = []
  activeTab: ManagedTab|null = null
  attached: ManagedTab[] = []
  detached: ManagedTab[] = []
  selected: ManagedTab[] = []

  get tabOpened$ () {
    return this.tabOpenedSubject.asObservable()
  }

  get tabClosed$ () {
    return this.tabClosedSubject.asObservable()
  }

  get tabDragActive$ () {
    return this.tabDragActiveSubject.asObservable()
  }

  getVisibleTabs (): ManagedTab[] {
    return this.visibleTabs
  }

  isVisible (tab: ManagedTab): boolean {
    return this.visibleTabs.includes(tab)
  }

  detachTab (tab: ManagedTab): void {
    this.detached.push(tab)
    this.visibleTabs = this.visibleTabs.filter(item => item !== tab)
  }

  attachTab (tab: ManagedTab): void {
    this.attached.push(tab)
    if (!this.visibleTabs.includes(tab)) {
      this.visibleTabs.push(tab)
    }
  }

  selectTab (tab: ManagedTab|null): void {
    if (tab) {
      this.selected.push(tab)
    }
    this.activeTab = tab
  }

  applyTabColor (tab: ManagedTab, color: string|null): void {
    tab.color = color
  }

  getTabSnapshot (tab: ManagedTab): WorkspaceTabSnapshot {
    return {
      id: String((tab as any).id),
      title: tab.title,
      color: tab.color,
    }
  }

  async openNewTerminalFromSelector (): Promise<ManagedTab|null> {
    const tab = fakeTab('new-terminal')
    this.visibleTabs.push(tab)
    this.tabOpenedSubject.next(tab)
    return tab
  }
}

const repository = new FakeRepository()
const adapter = new FakeAdapter()
const manager = new SpaceManagerService(repository as any, adapter as any)
let runtimeChanges = 0
manager.runtimeChanged$.subscribe(() => runtimeChanges++)

const normalTab = fakeTab('normal')
const untouchedNormalTab = fakeTab('untouched-normal')
adapter.visibleTabs.push(normalTab, untouchedNormalTab)

const workspaceA = manager.createWorkspace('A', '#111111')!
const tabA1 = fakeTab('a1')
const tabA2 = fakeTab('a2')
adapter.visibleTabs.push(tabA1, tabA2)
adapter.tabOpenedSubject.next(tabA1)
adapter.tabOpenedSubject.next(tabA2)

assert.deepStrictEqual(manager.getRuntimeView()[0].tabs.map(tab => tab.title), ['a1', 'a2'])
assert.strictEqual(tabA1.color, '#111111')
assert.strictEqual(tabA2.color, '#111111')

const workspaceB = manager.createWorkspace('B', '#222222')!
assert.deepStrictEqual(adapter.detached, [tabA1, tabA2])
assert.strictEqual(adapter.visibleTabs.includes(normalTab), true)

const tabB1 = fakeTab('b1')
adapter.visibleTabs.push(tabB1)
adapter.tabOpenedSubject.next(tabB1)
assert.strictEqual(tabB1.color, '#222222')

manager.switchWorkspace(workspaceA.id)
assert.strictEqual(adapter.visibleTabs.includes(tabB1), false)
assert.strictEqual(adapter.visibleTabs.includes(tabA1), true)
assert.strictEqual(adapter.visibleTabs.includes(tabA2), true)
assert.strictEqual(adapter.visibleTabs.includes(normalTab), true)
assert.strictEqual(adapter.selected[adapter.selected.length - 1], tabA1)

adapter.selectTab(tabA2)
manager.switchWorkspace(workspaceA.id)
assert.strictEqual(adapter.selected[adapter.selected.length - 1], tabA1)

manager.switchWorkspace(workspaceB.id)
assert.strictEqual(adapter.visibleTabs.includes(tabA1), false)
assert.strictEqual(adapter.visibleTabs.includes(tabB1), true)

adapter.activeTab = normalTab
manager.moveActiveTabToActiveWorkspace()
manager.moveActiveTabToActiveWorkspace()
assert.deepStrictEqual(
  manager.getRuntimeView().find(view => view.workspace.id === workspaceB.id)?.tabs.map(tab => tab.title),
  ['b1', 'normal'],
)

manager.deactivateWorkspace()
assert.strictEqual(adapter.visibleTabs.includes(tabB1), false)
assert.strictEqual(adapter.visibleTabs.includes(normalTab), false)
assert.strictEqual(adapter.visibleTabs.includes(untouchedNormalTab), true)

const unmanagedTab = fakeTab('unmanaged')
adapter.visibleTabs.push(unmanagedTab)
adapter.tabOpenedSubject.next(unmanagedTab)
assert.strictEqual(manager.getRuntimeView().some(view => view.tabs.some(tab => tab.title === 'unmanaged')), false)

const workspaceC = manager.createWorkspace('C', '#333333')!
const tabC1 = fakeTab('c1')
adapter.visibleTabs.push(tabC1)
adapter.tabOpenedSubject.next(tabC1)
const runtimeChangesBeforeClosingLastTab = runtimeChanges
adapter.visibleTabs = adapter.visibleTabs.filter(tab => tab !== tabC1)
adapter.tabClosedSubject.next(tabC1)
assert.deepStrictEqual(
  manager.getRuntimeView().find(view => view.workspace.id === workspaceC.id)?.tabs,
  [],
)
assert.strictEqual(runtimeChanges, runtimeChangesBeforeClosingLastTab + 1)
manager.switchWorkspace(workspaceC.id)
assert.strictEqual(adapter.visibleTabs.includes(tabC1), false)

const workspaceD = manager.createWorkspace('D', '#444444')!
const tabD1 = fakeTab('d1')
const tabD2 = fakeTab('d2')
adapter.visibleTabs.push(tabD1, tabD2)
adapter.tabOpenedSubject.next(tabD1)
adapter.tabOpenedSubject.next(tabD2)

const workspaceE = manager.createWorkspace('E', '#555555')!
const tabE1 = fakeTab('e1')
adapter.visibleTabs.push(tabE1)
adapter.tabOpenedSubject.next(tabE1)
manager.switchWorkspace(workspaceD.id)

adapter.tabDragActiveSubject.next(tabD2)
assert.strictEqual(manager.getDraggedTab(), tabD2)
assert.strictEqual(manager.moveDraggedTabToWorkspace(workspaceE.id), true)
assert.strictEqual(adapter.visibleTabs.includes(tabD2), true)
assert.strictEqual(tabD2.color, '#555555')
assert.deepStrictEqual(
  manager.getRuntimeView().find(view => view.workspace.id === workspaceD.id)?.tabs.map(tab => tab.title),
  ['d1'],
)
assert.deepStrictEqual(
  manager.getRuntimeView().find(view => view.workspace.id === workspaceE.id)?.tabs.map(tab => tab.title),
  ['e1', 'd2'],
)
assert.strictEqual(manager.getActiveWorkspace()?.id, workspaceE.id)
assert.strictEqual(adapter.selected[adapter.selected.length - 1], tabD2)

const runtimeChangesBeforeNoopDrop = runtimeChanges
assert.strictEqual(manager.moveDraggedTabToWorkspace(workspaceE.id), false)
assert.strictEqual(manager.moveDraggedTabToWorkspace('missing-workspace'), false)
assert.strictEqual(runtimeChanges, runtimeChangesBeforeNoopDrop)

adapter.tabDragActiveSubject.next(null)
assert.strictEqual(manager.getDraggedTab(), null)
assert.strictEqual(manager.moveDraggedTabToWorkspace(workspaceD.id), false)

assert.strictEqual(adapter.visibleTabs.includes(tabD2), true)

const workspaceF = manager.createWorkspace('F', '#666666')!
const tabF1 = fakeTab('f1')
const tabF2 = fakeTab('f2')
adapter.visibleTabs.push(tabF1, tabF2)
adapter.tabOpenedSubject.next(tabF1)
adapter.tabOpenedSubject.next(tabF2)
assert.strictEqual(tabF1.color, '#666666')
assert.strictEqual(tabF2.color, '#666666')

assert.strictEqual(manager.deleteWorkspace(workspaceF.id), true)
assert.strictEqual(manager.getActiveWorkspace(), null)
assert.strictEqual(manager.getRuntimeView().some(view => view.workspace.id === workspaceF.id), false)
assert.strictEqual(adapter.visibleTabs.includes(tabF1), true)
assert.strictEqual(adapter.visibleTabs.includes(tabF2), true)
assert.strictEqual(tabF1.color, null)
assert.strictEqual(tabF2.color, null)
assert.strictEqual(adapter.selected[adapter.selected.length - 1], tabF1)

const workspaceG = manager.createWorkspace('G', '#777777')!
const tabG1 = fakeTab('g1')
adapter.visibleTabs.push(tabG1)
adapter.tabOpenedSubject.next(tabG1)
const workspaceH = manager.createWorkspace('H', '#888888')!
const tabH1 = fakeTab('h1')
adapter.visibleTabs.push(tabH1)
adapter.tabOpenedSubject.next(tabH1)
adapter.selectTab(tabH1)
assert.strictEqual(adapter.visibleTabs.includes(tabG1), false)

assert.strictEqual(manager.deleteWorkspace(workspaceG.id), true)
assert.strictEqual(manager.getActiveWorkspace()?.id, workspaceH.id)
assert.strictEqual(adapter.visibleTabs.includes(tabG1), true)
assert.strictEqual(tabG1.color, null)
assert.strictEqual(adapter.selected[adapter.selected.length - 1], tabH1)
assert.strictEqual(
  manager.getRuntimeView().some(view => view.tabs.some(tab => tab.title === 'g1')),
  false,
)

const runtimeChangesBeforeMissingDelete = runtimeChanges
assert.strictEqual(manager.deleteWorkspace('missing-workspace'), false)
assert.strictEqual(runtimeChanges, runtimeChangesBeforeMissingDelete)

manager.dispose()
console.log('manager tests passed')

function fakeTab (title: string): ManagedTab {
  return {
    id: title,
    title,
    customTitle: '',
    color: null,
  } as any
}
