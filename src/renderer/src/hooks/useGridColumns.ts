import { useState, useEffect } from 'react';

export function useGridColumns(): number {
  const [columns, setColumns] = useState(() => getColumns(window.innerWidth));

  function getColumns(width: number): number {
    if (width >= 1280) return 6;
    if (width >= 1024) return 5;
    if (width >= 768) return 4;
    if (width >= 640) return 3;
    return 2;
  }

  useEffect(() => {
    const handleResize = () => {
      const next = getColumns(window.innerWidth);
      setColumns((prev) => (prev !== next ? next : prev));
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return columns;
}
