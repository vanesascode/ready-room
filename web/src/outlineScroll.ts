export function scrollTopToReveal(
  itemTop: number,
  itemHeight: number,
  scrollTop: number,
  viewHeight: number,
): number {
  if (itemTop < scrollTop) {
    return itemTop;
  }
  if (itemTop + itemHeight > scrollTop + viewHeight) {
    return itemTop + itemHeight - viewHeight;
  }
  return scrollTop;
}
