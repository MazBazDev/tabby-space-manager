const TOOLBAR_STYLE_ID = 'space-manager-toolbar-styles'
const MAX_WORKSPACE_LABEL_LENGTH = 18

export function installWorkspaceToolbarStyles (): void {
  if (typeof document === 'undefined' || document.getElementById(TOOLBAR_STYLE_ID)) {
    return
  }

  const style = document.createElement('style')
  style.id = TOOLBAR_STYLE_ID
  style.textContent = `
    app-root > .content > .tab-bar > .inset.background {
      order: -2;
    }

    app-root > .content > .tab-bar > .tabs + .btn-group.background {
      order: -1;
      flex: 0 0 auto;
      align-items: center;
      gap: 2px;
      padding: 0 6px;
      border-right: 1px solid color-mix(in srgb, var(--bs-body-color) 12%, transparent);
    }

    app-root > .content > .tab-bar > .tabs + .btn-group.background > .d-flex {
      align-items: center;
    }

    .btn-tab-bar:has(svg.space-manager-workspace-icon) {
      position: relative;
      height: calc(var(--tabs-height) - 7px);
      line-height: 1;
      margin: 4px 0 3px;
      padding: 0 9px;
      border-radius: 7px 7px 0 0;
      color: var(--bs-body-color);
      opacity: 0.68;
      text-transform: none;
      box-shadow: inset 0 -1px 0 transparent;
      transition: 0.14s background ease-out, 0.14s opacity ease-out, 0.14s box-shadow ease-out;
    }

    .btn-tab-bar:has(svg.space-manager-workspace-icon):hover {
      background: color-mix(in srgb, var(--bs-body-color) 9%, transparent) !important;
      opacity: 0.94;
    }

    .btn-tab-bar:has(svg.space-manager-workspace-icon.is-active) {
      height: var(--tabs-height);
      margin: 0;
      padding-top: 2px;
      background: color-mix(in srgb, var(--theme-bg) 76%, var(--bs-body-color) 10%) !important;
      opacity: 1;
      box-shadow:
        inset 0 1px 0 color-mix(in srgb, var(--bs-body-color) 18%, transparent),
        inset 0 -2px 0 var(--theme-bg);
    }

    .btn-tab-bar:has(svg.space-manager-workspace-icon.is-active)::before {
      content: "";
      position: absolute;
      left: 7px;
      right: 7px;
      top: 0;
      height: 2px;
      border-radius: 0 0 2px 2px;
      background: currentColor;
      opacity: 0.38;
    }

    .btn-tab-bar:has(svg.space-manager-workspace-icon.is-active):hover {
      background: color-mix(in srgb, var(--theme-bg) 72%, var(--bs-body-color) 14%) !important;
      opacity: 1;
    }

    .btn-tab-bar svg.space-manager-workspace-icon {
      width: auto !important;
      height: calc(21px * var(--spaciness)) !important;
      max-width: 160px;
      overflow: visible;
    }
  `
  document.head.appendChild(style)
}

export function workspaceToolbarIcon (name: string, color: string, active: boolean): string {
  const label = truncateLabel(name)
  const width = Math.min(160, 24 + label.length * 7)
  const activeClass = active ? ' is-active' : ''
  const activeAccent = active
    ? `<rect x="0" y="19" width="${width}" height="2" rx="1" fill="${escapeAttribute(color)}"></rect>`
    : ''
  const labelWeight = active ? 700 : 600

  return `
    <svg class="space-manager-workspace-icon${activeClass}" viewBox="0 0 ${width} 21" width="${width}" height="21" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="7" cy="10" r="4" fill="${escapeAttribute(color)}"></circle>
      <circle cx="7" cy="10" r="5.5" fill="none" stroke="${escapeAttribute(color)}" stroke-opacity="${active ? '0.85' : '0.28'}" stroke-width="1"></circle>
      <text x="18" y="14" fill="currentColor" font-size="11.5" font-weight="${labelWeight}" font-family="inherit">${escapeText(label)}</text>
      ${activeAccent}
    </svg>
  `
}

function truncateLabel (label: string): string {
  const trimmed = label.trim()
  if (trimmed.length <= MAX_WORKSPACE_LABEL_LENGTH) {
    return trimmed
  }

  return `${trimmed.slice(0, MAX_WORKSPACE_LABEL_LENGTH - 3)}...`
}

function escapeText (value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function escapeAttribute (value: string): string {
  return escapeText(value)
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
