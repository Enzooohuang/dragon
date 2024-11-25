import { useEffect, RefObject } from 'react';

export const useScrollable = (ref: RefObject<HTMLElement>) => {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const handleWheel = (event: WheelEvent) => {
      if (element.classList.contains('App')) {
        const target = event.target as HTMLElement;
        const isScrollableChild = target.closest('.editor');
        
        if (!isScrollableChild) {
          event.preventDefault();
          event.stopPropagation();
        }
      }
    };

    element.addEventListener('wheel', handleWheel, { passive: false });
    
    return () => {
      element.removeEventListener('wheel', handleWheel);
    };
  }, [ref]);
}; 