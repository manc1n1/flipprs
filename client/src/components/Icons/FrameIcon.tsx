import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

import { PixelSvg } from '.';

const FRAME_MS = 45;

interface IFrameIconProps {
  frames: string[];
  isOpen: boolean;
}

const FrameIcon = ({ frames, isOpen }: IFrameIconProps) => {
  const reduced = useReducedMotion();
  const target = isOpen ? frames.length - 1 : 0;
  const [frame, setFrame] = useState(target);

  useEffect(() => {
    if (frame === target) return;

    const timeout = setTimeout(
      () => setFrame(reduced ? target : frame + Math.sign(target - frame)),
      reduced ? 0 : FRAME_MS,
    );
    return () => clearTimeout(timeout);
  }, [frame, reduced, target]);

  return (
    <PixelSvg
      aria-hidden='true'
      width={24}
      height={24}
    >
      <path d={frames[frame]} />
    </PixelSvg>
  );
};

export default FrameIcon;
