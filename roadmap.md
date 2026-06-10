# Tabby Space Manager Roadmap

## Vision

Build a Tabby plugin that adds project-oriented workspaces. Each workspace groups top-level Tabby terminal tabs, can be switched from a lightweight plugin UI, and can be hidden without killing its running terminal processes.

The plugin should stay close to Tabby's public APIs and native components whenever possible. Custom UI should remain focused and minimal in V1, with the same code quality and domain separation as `tabby-host-library`.

## Core Product Rules

- A workspace represents one project or working context.
- A workspace is a group of top-level Tabby tabs.
- A top-level tab may contain splits; V1 keeps those splits grouped under the same tab item.
- Switching workspaces must only change what is visible.
- Hiding or switching away from a workspace must not close, destroy, or kill its terminals.
- Normal Tabby tabs outside the workspace system must keep working independently.
- Normal tabs must remain visible regardless of the active workspace.
- Workspace tabs for the active workspace are visible in Tabby's native tab bar.
- Workspace tabs for inactive workspaces are hidden from Tabby's native tab bar but kept alive while Tabby is running.
- Workspace color is a visual indicator applied only to native tab headers/headerlist entries for visible workspace tabs.

## V1 Scope

### Plugin Foundation

- Create a clean Tabby plugin scaffold:
  - `package.json`
  - `tsconfig.json`
  - `webpack.config.js`
  - `src/index.ts`
- Use TypeScript.
- Use Angular providers expected by Tabby plugins.
- Keep the architecture split by responsibility instead of concentrating logic in the entrypoint.
- Follow the `tabby-host-library` architecture style:
  - pure domain model and state functions;
  - thin Tabby adapter/repository layer;
  - small providers;
  - UI separated from domain and Tabby side effects;
  - focused domain tests.

### Native Tabby Integrations

Use native Tabby APIs and providers where possible:

- `AppService` for tab selection, insertion, removal, active tab tracking, and selector UI.
- `ProfilesService` or native profile selector flows for opening new terminals.
- `ConfigProvider` for persisted plugin defaults and known workspaces.
- `CommandProvider` for user actions.
- `ToolbarButtonProvider` for a visible workspace entrypoint.
- `HotkeyProvider` for configurable shortcuts.

Encapsulate sensitive Tabby calls behind a dedicated adapter so the rest of the plugin does not depend directly on detach/attach details.

### Workspace Management

Implement a `SpaceManagerService` responsible for:

- Creating workspaces.
- Naming and tracking workspaces.
- Assigning a color to each workspace.
- Activating and deactivating workspaces.
- Tracking runtime membership between workspaces and top-level Tabby tabs.
- Automatically adding newly opened top-level terminal tabs to the active workspace.
- Keeping tabs opened while no workspace is active outside the workspace system.
- Switching between workspaces.
- Hiding inactive workspace tabs without destroying terminal sessions.
- Re-attaching hidden workspace tabs when their workspace becomes active again.
- Keeping normal Tabby tabs outside the managed workspace system.
- Moving the active tab into the active workspace from the panel.

The intended implementation model:

- A workspace is not required to be a `SplitTabComponent`.
- A workspace owns a runtime list of top-level `BaseTabComponent` instances.
- If a top-level tab contains splits, the whole top-level tab belongs to the workspace.
- When a workspace becomes inactive, remove its tabs from `AppService.tabs` with a non-destructive detach operation.
- When a workspace becomes active, add its tabs back with a raw/add operation and select an appropriate workspace tab.
- Never use close/destroy operations during normal switch or hide flows.

### Commands

V1 should expose these commands:

- Open Workspace Panel
- Create Workspace
- Switch Workspace
- Rename Workspace
- Deactivate Workspace
- Move Active Tab To Active Workspace
- New Terminal In Active Workspace

Out of V1 unless especially simple:

- Delete Workspace, because it needs explicit terminal shutdown or detachment decisions.
- Remove Tab From Workspace.
- Reorder Workspace Tabs.

### UX

- Add one fixed toolbar button for Tabby Space Manager.
- The toolbar button opens a compact Angular modal/panel.
- The panel shows one button/item per workspace.
- The active workspace is expanded in the panel.
- The expanded workspace lists its top-level tabs.
- Clicking a workspace switches to it and makes only its workspace tabs visible.
- Deactivating the active workspace hides all workspace tabs and leaves normal tabs visible.
- Creating a workspace asks for a name and color.
- Renaming a workspace also allows changing its color.
- Creating a new terminal from a workspace uses Tabby's native profile/terminal selector flow.
- Keep labels simple:
  - Workspace
  - Create Workspace
  - Switch Workspace
  - Deactivate Workspace
  - Rename Workspace
  - New Terminal
  - Move Active Tab

## Persistence And Recovery

Runtime behavior:

- Hidden workspace tabs must keep their terminals alive while Tabby itself is still running.
- Switching workspaces must not interrupt running commands.
- Runtime tab membership is kept in memory.

Application restart behavior:

- Terminal processes cannot survive a full Tabby quit.
- V1 persists workspace metadata only.
- V1 does not promise terminal, process, split, or layout recovery after restart.
- If Tabby's own session recovery later exposes a clean public path for this, full workspace tab recovery can be considered post-V1.

Persisted metadata should include at minimum:

- Workspace id
- Workspace name
- Workspace color
- Last active workspace id

Later versions may persist:

- Runtime tab membership recovery tokens
- Split layouts
- Working directories
- Startup commands
- Terminal profile references

## Testing And Acceptance Criteria

### Build Checks

- TypeScript build passes.
- Webpack build passes.
- Domain tests pass.
- No generated or unrelated files are committed accidentally.

### Domain Tests

- Create, rename, recolor, activate, and deactivate workspaces.
- Normalize missing, duplicated, or corrupted workspace state.
- Preserve only valid metadata in persisted state.
- Keep runtime tab membership out of persisted V1 metadata.

### Manager Tests With Fake Tabby Adapter

- Switching workspaces detaches only tabs belonging to the previously active workspace.
- Switching workspaces re-attaches only tabs belonging to the newly active workspace.
- Normal tabs are never detached by workspace switches.
- New top-level tabs are captured only when a workspace is active.
- New tabs opened while no workspace is active remain normal tabs.
- Moving the active tab into the active workspace registers it without duplicating it.
- Switch and hide flows never call close or destroy APIs.

### Manual Smoke Tests

- Create two workspaces with different colors.
- Activate workspace A and open two terminals.
- Start a long-running command in workspace A.
- Switch to workspace B.
- Confirm workspace A tabs disappear from the native tab bar.
- Confirm normal tabs remain visible and independent from managed workspaces.
- Switch back to workspace A.
- Confirm the long-running command is still alive.
- Rename workspace A and change its color.
- Confirm visible workspace tab headers update to the new color.
- Deactivate the active workspace.
- Confirm workspace tabs are hidden and their terminals are not closed.

### Safety Tests

- Switching workspaces must not call tab close APIs.
- Hiding workspaces must not call terminal destroy APIs.
- Deleting or stopping workspace terminals must be a separate explicit action outside normal V1 switch/hide behavior.

## Post-V1 Ideas

- Delete workspace with explicit terminal shutdown or detach confirmation.
- Remove a tab from a workspace.
- Reorder tabs inside a workspace.
- Per-workspace quick switch hotkeys.
- Space templates with predefined terminals.
- Per-terminal cwd and startup commands.
- Adopt current Tabby tab into a selected workspace, not only the active one.
- Move terminal between workspaces.
- Dedicated lightweight spaces side panel.
- Import/export workspace definitions.
- Project auto-detection from current directory.
- Better restart recovery for tabs and split layouts.

## Open Technical Risks

- Confirm the exact safest public API path for detaching and re-attaching tabs without destroying terminal sessions.
- Confirm that `AppService.removeTab` can be used as a non-destructive detach operation in this plugin context.
- Confirm that `AppService.addTabRaw` or an equivalent raw attach operation restores hidden tabs correctly.
- Confirm how Tabby's session recovery interacts with tabs removed from the visible `AppService.tabs` list.
- Confirm whether hidden tabs keep all expected lifecycle behavior while detached.
- Confirm how reliably toolbar and command UI refresh when workspace metadata changes.
- Confirm the best native flow for opening a new terminal/profile and assigning the resulting tab to the active workspace.

## Defaults Chosen

- Package name: `tabby-space-manager`.
- V1 model: workspace as a runtime group of top-level Tabby tabs.
- V1 UI: fixed toolbar button plus compact modal/panel.
- Workspace creation: name plus color.
- Workspace tab color: headerlist/native tab header only.
- Tab bar policy: normal tabs plus tabs from the active workspace.
- Inactive workspace tabs: hidden but alive while Tabby runs.
- Tabs opened with no active workspace: normal unmanaged tabs.
- Tabs opened while a workspace is active: automatically added to that workspace.
- Full quit behavior: restore workspace metadata only, not terminal processes or layouts.
