import { nextTick } from 'vue';
import { ACTIVE_BRANCH_SELECTOR, GROUP_SELECTOR, OPEN_GROUP_SELECTOR } from './constants.js';

/**
 * The DOM side of the accordion. Each group's open state lives inside
 * VitePress's `VPSidebarItem`, so groups are opened and closed by clicking
 * their caret, which keeps that state in sync.
 */

/** Whether `item` is a group that is currently open. */
export function isOpenGroup(item: Element): boolean {
  return item.matches(OPEN_GROUP_SELECTOR);
}

/** The sidebar items at the same level as `item`. */
export function getSiblingItems(item: Element): Element[] {
  // Top-level groups are each wrapped in their own `.group` element.
  const scope = item.classList.contains('level-0')
    ? item.closest('.VPSidebar')?.querySelectorAll('.group > .VPSidebarItem')
    : item.parentElement?.children;
  return Array.from(scope ?? []).filter((element) => element !== item);
}

/** Opens or closes `group` by clicking its caret. */
export function toggleGroup(group: Element): void {
  group.querySelector<HTMLButtonElement>(':scope > .item > .caret')?.click();
}

/** Closes the open groups beside `item`, and any open groups inside them. */
export function closeOpenSiblings(item: Element): void {
  for (const sibling of getSiblingItems(item)) {
    const openGroups = [sibling, ...sibling.querySelectorAll(GROUP_SELECTOR)].filter(isOpenGroup);
    // Innermost first, so each caret is clicked while its group is laid out.
    for (const group of openGroups.reverse()) toggleGroup(group);
  }
}

/**
 * Opens any group in the current page's branch the reader had closed, and
 * leaves every other group as it is. VitePress only opens the branch itself
 * when the page moves into a different one.
 */
export function openActiveBranch(root: ParentNode = document): void {
  for (const item of root.querySelectorAll(ACTIVE_BRANCH_SELECTOR)) {
    if (item.matches(GROUP_SELECTOR) && !isOpenGroup(item)) toggleGroup(item);
  }
}

/**
 * Opens the current page's branch and closes the branches left open beside
 * it. VitePress only opens the branch itself when the page moves into a
 * different one, not when the reader had closed the one it is in.
 */
export function keepActiveBranchOnly(root: ParentNode = document): void {
  for (const item of root.querySelectorAll(ACTIVE_BRANCH_SELECTOR)) {
    if (item.matches(GROUP_SELECTOR) && !isOpenGroup(item)) toggleGroup(item);
    closeOpenSiblings(item);
  }
}

function headerOf(item: Element): Element {
  return item.querySelector(':scope > .item') ?? item;
}

/**
 * Runs `change`, then scrolls the sidebar so `item`'s heading is where it was.
 * Closing a long group above it would otherwise pull it out of view.
 */
export async function keepInPlace(item: Element, change: () => void): Promise<void> {
  const header = headerOf(item);
  const top = header.getBoundingClientRect().top;
  change();
  // Vue closes the groups on its next tick, still ahead of the next paint.
  await nextTick();
  const sidebar = item.closest('.VPSidebar');
  const moved = header.getBoundingClientRect().top - top;
  if (sidebar && moved) sidebar.scrollTop += moved;
}

/** The current page's link in the sidebar, or the nearest group above it, if it is in view. */
export function getActiveItemInView(root: ParentNode = document): Element | undefined {
  return Array.from(root.querySelectorAll(ACTIVE_BRANCH_SELECTOR))
    .filter((item) => {
      const view = item.closest('.VPSidebar')!.getBoundingClientRect();
      const { top, bottom, height } = headerOf(item).getBoundingClientRect();
      return height > 0 && bottom > view.top && top < view.bottom;
    })
    .pop();
}
