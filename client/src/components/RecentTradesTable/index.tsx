import { Table } from '../Table';
import { columns } from './columns';

import { TTimeseries } from '@/types/chart';

interface IRecentTradesTableProps {
  timeseries?: TTimeseries[];
  loading?: boolean;
}

const RecentTradesTable = ({
  timeseries,
  loading,
}: IRecentTradesTableProps) => {
  return (
    <Table
      columns={columns}
      data={timeseries}
      loading={loading}
    />
  );
};

export default RecentTradesTable;
