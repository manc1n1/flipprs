import { Table } from '../Table';
import { columns } from './columns';

import { TTimeseries } from '@/types/chart';

const getRowKey = (row: TTimeseries) => row.timestamp;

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
      getRowKey={getRowKey}
      data={timeseries}
      loading={loading}
    />
  );
};

export default RecentTradesTable;
