import FrameIcon from '@/components/Icons/FrameIcon';

const FRAMES = [
  'M1 4h22v2H1zM1 11h22v2H1zM1 18h22v2H1z',
  'M1 7h22v2H1zM1 11h22v2H1zM1 15h22v2H1z',
  'M1 11h22v2H1z',
  'M2 9h6v2H2zM16 9h6v2h-6zM8 11h8v2H8zM2 13h6v2H2zM16 13h6v2h-6z',
  'M3 3h2v2H3zM5 5h2v2H5zM7 7h2v2H7zM9 9h2v2H9zM11 11h2v2h-2zM13 13h2v2h-2zM15 15h2v2h-2zM17 17h2v2h-2zM19 19h2v2h-2zM19 3h2v2h-2zM17 5h2v2h-2zM15 7h2v2h-2zM13 9h2v2h-2zM9 13h2v2H9zM7 15h2v2H7zM5 17h2v2H5zM3 19h2v2H3z',
];

const AnimatedMenuIcon = ({ isOpen }: { isOpen: boolean }) => (
  <FrameIcon
    frames={FRAMES}
    isOpen={isOpen}
  />
);

export default AnimatedMenuIcon;
