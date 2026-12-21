import { useEffect, useRef } from 'react';

export default function useAutoScrollCarousel(
  itemCount,
  itemsPerView,
  itemStep,
  interval = 3500,
) {
  const scrollRef = useRef(null);
  const firstVisibleIndex = useRef(0);
  const isInteracting = useRef(false);

  useEffect(() => {
    if (itemCount <= itemsPerView || itemStep <= 0) return undefined;

    const advance = () => {
      if (isInteracting.current) return;

      const nextIndex =
        firstVisibleIndex.current >= itemCount
          ? 0
          : firstVisibleIndex.current + 1;
      firstVisibleIndex.current = nextIndex;
      scrollRef.current?.scrollTo({
        x: nextIndex * itemStep,
        animated: nextIndex !== 0,
      });
    };
    const initialDelay = interval - (Date.now() % interval);
    let timer;
    const initialTimer = setTimeout(() => {
      advance();
      timer = setInterval(advance, interval);
    }, initialDelay);

    return () => {
      clearTimeout(initialTimer);
      if (timer) clearInterval(timer);
    };
  }, [interval, itemCount, itemsPerView, itemStep]);

  const onScrollBeginDrag = () => {
    isInteracting.current = true;
  };

  const onScrollEnd = event => {
    if (itemStep > 0) {
      const physicalIndex = Math.round(
        event.nativeEvent.contentOffset.x / itemStep,
      );
      const logicalIndex =
        itemCount > itemsPerView && physicalIndex >= itemCount
          ? physicalIndex - itemCount
          : physicalIndex;
      firstVisibleIndex.current = Math.max(0, logicalIndex);
      if (logicalIndex !== physicalIndex) {
        scrollRef.current?.scrollTo({
          x: logicalIndex * itemStep,
          animated: false,
        });
      }
    }
    isInteracting.current = false;
  };

  return { scrollRef, onScrollBeginDrag, onScrollEnd };
}
