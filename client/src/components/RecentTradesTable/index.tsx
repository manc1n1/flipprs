import { columns } from './columns';

import { Table } from '@/components/Table';

import type { TTimeseries } from '@/types/chart';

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
      label='Recent trades'
      columns={columns}
      rows={timeseries}
      getRowKey={getRowKey}
      loading={loading}
    />
  );
};

export default RecentTradesTable;
