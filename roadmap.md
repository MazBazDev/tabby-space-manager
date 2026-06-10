# Tabby Space Manager Roadmap

## Vision

Build a Tabby plugin that adds project-oriented spaces. Each space contains its own terminals and splits, can be switched from a native Tabby UI, and can be hidden without killing its running terminal processes.

The plugin should stay close to Tabby's public APIs and native components whenever possible. Custom UI should be minimal in V1.

## Core Product Rules

- A space represents one project or working context.
- A space contains multiple terminals, preferably using Tabby's native split/tab components.
- Switching spaces must only change what is visible.
- Hiding or switching away from a space must not close, destroy, or kill its terminals.
- Normal Tabby tabs should keep working independently.
- The native Tabby tab bar should show normal tabs plus the active managed space only.
- Inactive managed spaces should be switchable through the plugin, but hidden from the native tab bar.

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

### Native Tabby Integrations

Use native Tabby APIs and providers where possible:

- `AppService` for tab selection, insertion, removal, and selector UI.
- `TabsService` for creating Tabby tab components.
- `SplitTabComponent` as the internal container for a space.
- `ConfigProvider` for persisted plugin defaults and known spaces.
- `CommandProvider` for user actions.
- `ToolbarButtonProvider` for a visible switch/create entrypoint.
- `HotkeyProvider` for configurable shortcuts.

### Space Management

Implement a `SpaceManagerService` responsible for:

- Creating spaces.
- Naming and tracking spaces.
- Creating one empty terminal when a new space is opened.
- Switching between spaces.
- Hiding inactive spaces without destroying their terminal sessions.
- Re-attaching a hidden space when it becomes active again.
- Keeping normal Tabby tabs outside the managed space system.

The intended implementation model:

- A managed space is backed by a top-level `SplitTabComponent`.
- When a space becomes inactive, remove it from `AppService.tabs` with a non-destructive remove operation.
- When a space becomes active, add it back with a raw/add operation and select it.
- Never use close/destroy operations during normal switch or hide flows.

### Commands

V1 should expose these commands:

- Create Space
- Switch Space
- Rename Space
- Hide Active Space

Optional if simple:

- Delete Space, with explicit terminal shutdown confirmation.

### UX

- Use Tabby's native selector/palette for switching spaces.
- Add a toolbar button that opens the space selector.
- Avoid a large custom management panel in V1.
- Keep text and labels simple:
  - Space
  - Create Space
  - Switch Space
  - Hide Space
  - Rename Space

## Persistence And Recovery

Runtime behavior:

- Hidden spaces must keep their terminals alive while Tabby itself is still running.
- Switching spaces must not interrupt running commands.

Application restart behavior:

- Terminal processes cannot survive a full Tabby quit.
- The plugin should persist enough metadata to recreate known spaces after restart.
- If full split layout recovery is possible through public Tabby APIs, support it.
- If full layout recovery is not cleanly supported, V1 may restore named spaces with a default terminal and document the limitation.

Persisted metadata should include at minimum:

- Space id
- Space name
- Last active space id

Later versions may persist:

- Layout
- Working directories
- Startup commands
- Terminal profile references

## Testing And Acceptance Criteria

### Build Checks

- TypeScript build passes.
- Webpack build passes.
- No generated or unrelated files are committed accidentally.

### Manual Smoke Tests

- Create two spaces.
- Start a long-running command in space A.
- Switch to space B.
- Confirm space A disappears from the native tab bar.
- Switch back to space A.
- Confirm the long-running command is still alive.
- Open a normal Tabby tab.
- Confirm normal tabs remain visible and independent from managed spaces.
- Rename a space and confirm the visible tab label updates.
- Hide the active space and confirm its terminals are not closed.

### Safety Tests

- Switching spaces must not call tab close APIs.
- Hiding spaces must not call terminal destroy APIs.
- Deleting or stopping a space must be a separate explicit action.

## Post-V1 Ideas

- Space templates with predefined terminals.
- Per-terminal cwd and startup commands.
- Adopt current Tabby tab into active space.
- Move terminal between spaces.
- Quick switch hotkeys for previous/next space.
- Dedicated lightweight spaces panel.
- Import/export workspace definitions.
- Project auto-detection from current directory.
- Better restart recovery for split layouts.

## Open Technical Risks

- Confirm the exact safest public API path for detaching and re-attaching tabs without destroying terminal sessions.
- Confirm whether `SplitTabComponent` layouts can be serialized and restored without relying on private internals.
- Confirm how Tabby's session recovery interacts with tabs removed from the visible `AppService.tabs` list.
- Confirm whether hidden tabs keep all expected lifecycle behavior while detached.

## Defaults Chosen

- Package name: `tabby-space-manager`.
- V1 creation mode: config plus native UI.
- New space default: one empty terminal.
- Switch UI: native Tabby selector/palette.
- Tab bar policy: normal tabs plus active managed space.
- Inactive spaces: hidden but alive while Tabby runs.
- Full quit behavior: restore metadata/layout where possible, but do not promise process survival.
