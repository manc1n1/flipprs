import styles from './AnimatedTrashIcon.module.css';

import { Icon, type IconNode } from 'lucide-react';

const CAN: IconNode = [
  ['path', { d: 'M10 11v6', key: 'left' }],
  ['path', { d: 'M14 11v6', key: 'right' }],
  ['path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6', key: 'can' }],
];

const AnimatedTrashIcon = () => (
  <Icon
    iconNode={CAN}
    className={styles.icon}
  >
    <g className={styles.lid}>
      <path d='M3 6h18' />
      <path d='M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' />
    </g>
  </Icon>
);

export default AnimatedTrashIcon;
