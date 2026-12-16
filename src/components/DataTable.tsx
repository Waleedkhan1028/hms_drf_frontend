import { useMemo, useState, type ReactNode } from 'react';
import {
  Box,
  Card,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import SearchBar from './SearchBar';
import FilterPanel from './FilterPanel';
import LoadingSpinner from './LoadingSpinner';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';
import Pagination from './Pagination';

export interface ColumnDef<T> {
  id: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  sortValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
  hideOnMobileCard?: boolean;
}

interface DataTableProps<T> {
  rows: T[];
  columns: ColumnDef<T>[];
  getRowId: (row: T) => string | number;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  mobileCardRenderer?: (row: T) => ReactNode;
  defaultRowsPerPage?: number;
}

export default function DataTable<T>({
  rows,
  columns,
  getRowId,
  loading = false,
  error = null,
  onRetry,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search records...',
  filters,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  mobileCardRenderer,
  defaultRowsPerPage = 10,
}: DataTableProps<T>) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(defaultRowsPerPage);

  const sortedRows = useMemo(() => {
    if (!sortBy) return rows;
    const col = columns.find((c) => c.id === sortBy);
    if (!col?.sortValue) return rows;
    const getter = col.sortValue;
    return [...rows].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      if (av < bv) return sortOrder === 'asc' ? -1 : 1;
      if (av > bv) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [rows, columns, sortBy, sortOrder]);

  const maxPage = Math.max(0, Math.ceil(sortedRows.length / rowsPerPage) - 1);
  const safePage = Math.min(page, maxPage);

  const paginatedRows = useMemo(
    () =>
      sortedRows.slice(
        safePage * rowsPerPage,
        safePage * rowsPerPage + rowsPerPage
      ),
    [sortedRows, safePage, rowsPerPage]
  );

  function handleSort(columnId: string) {
    if (sortBy === columnId) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(columnId);
      setSortOrder('asc');
    }
  }

  return (
    <Card sx={{ overflow: 'hidden' }}>
      {(onSearchChange || filters) && (
        <Box
          sx={{
            p: { xs: 1.5, sm: 2 },
            borderBottom: '1px solid',
            borderColor: 'divider',
          }}
        >
          <FilterPanel>
            {onSearchChange && (
              <Box sx={{ flex: 1, minWidth: { xs: '100%', sm: 220 } }}>
                <SearchBar
                  value={searchValue ?? ''}
                  onChange={(val) => {
                    setPage(0);
                    onSearchChange(val);
                  }}
                  placeholder={searchPlaceholder}
                />
              </Box>
            )}
            {filters}
          </FilterPanel>
        </Box>
      )}

      {error ? (
        <Box sx={{ p: 2 }}>
          <ErrorState message={error} onRetry={onRetry} />
        </Box>
      ) : loading ? (
        <LoadingSpinner />
      ) : paginatedRows.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : isMobile ? (
        <Stack spacing={1.5} sx={{ p: 1.5 }}>
          {paginatedRows.map((row) =>
            mobileCardRenderer ? (
              <Box key={getRowId(row)}>{mobileCardRenderer(row)}</Box>
            ) : (
              <Box
                key={getRowId(row)}
                sx={{
                  p: 1.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 2,
                  bgcolor: 'background.paper',
                }}
              >
                <Stack spacing={1}>
                  {columns
                    .filter((col) => !col.hideOnMobileCard)
                    .map((col) => (
                      <Box
                        key={col.id}
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 1.5,
                          flexWrap: 'wrap',
                        }}
                      >
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ fontWeight: 600 }}
                        >
                          {col.label}
                        </Typography>
                        <Box sx={{ textAlign: 'right', maxWidth: '100%' }}>
                          {col.render(row)}
                        </Box>
                      </Box>
                    ))}
                </Stack>
              </Box>
            )
          )}
        </Stack>
      ) : (
        <TableContainer sx={{ overflowX: 'auto' }}>
          <Table size="medium">
            <TableHead>
              <TableRow>
                {columns.map((col) => (
                  <TableCell key={col.id} align={col.align || 'left'}>
                    {col.sortValue ? (
                      <TableSortLabel
                        active={sortBy === col.id}
                        direction={sortBy === col.id ? sortOrder : 'asc'}
                        onClick={() => handleSort(col.id)}
                      >
                        {col.label}
                      </TableSortLabel>
                    ) : (
                      col.label
                    )}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedRows.map((row) => (
                <TableRow key={getRowId(row)} hover>
                  {columns.map((col) => (
                    <TableCell key={col.id} align={col.align || 'left'}>
                      {col.render(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {!loading && !error && sortedRows.length > 0 && (
        <Pagination
          count={sortedRows.length}
          page={safePage}
          rowsPerPage={rowsPerPage}
          onPageChange={setPage}
          onRowsPerPageChange={(nextRows) => {
            setRowsPerPage(nextRows);
            setPage(0);
          }}
        />
      )}
    </Card>
  );
}
