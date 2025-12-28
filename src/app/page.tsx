'use client';

import dynamic from 'next/dynamic';

const SpriteWeaverMain = dynamic(() => import('@/components/sprite-weaver/main'), {
  ssr: false,
  loading: () => <div className="flex h-screen w-full items-center justify-center bg-background"><p>Loading Editor...</p></div>,
});


export default function Home() {
  return <SpriteWeaverMain />;
}
