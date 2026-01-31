"use client";

import { useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { useGridStore } from "@/stores/grid-store";

export function DataGrid() {
  const { headers, rows, selectedRows, toggleRow, selectAll, deselectAll, updateCell } =
    useGridStore();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");

  const columns = useMemo<ColumnDef<Record<string, string>>[]>(() => {
    const selectCol: ColumnDef<Record<string, string>> = {
      id: "select",
      header: () => (
        <input
          type="checkbox"
          checked={selectedRows.size === rows.length && rows.length > 0}
          onChange={() =>
            selectedRows.size === rows.length ? deselectAll() : selectAll()
          }
          className="h-4 w-4"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={selectedRows.has(row.index)}
          onChange={() => toggleRow(row.index)}
          className="h-4 w-4"
        />
      ),
      size: 40,
    };

    const dataCols: ColumnDef<Record<string, string>>[] = headers.map(
      (header) => ({
        accessorKey: header,
        header,
        cell: ({ row, column }) => {
          const value = row.getValue(column.id) as string;
          return (
            <input
              type="text"
              value={value || ""}
              onChange={(e) =>
                updateCell(row.index, column.id, e.target.value)
              }
              className="w-full bg-transparent px-1 py-0.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 rounded"
            />
          );
        },
      })
    );

    return [selectCol, ...dataCols];
  }, [headers, rows.length, selectedRows, toggleRow, selectAll, deselectAll, updateCell]);

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  if (headers.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-lg border bg-white text-sm text-gray-500">
        Conecte uma planilha Google Sheets para ver os dados
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-lg border bg-white">
      <div className="flex items-center justify-between border-b px-4 py-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Buscar..."
            className="rounded-md border px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <span className="text-xs text-gray-500">
            {selectedRows.size} de {rows.length} selecionados
          </span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b bg-gray-50">
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className="cursor-pointer px-3 py-2 text-left text-xs font-medium text-gray-600 hover:text-gray-900"
                  >
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
                    {header.column.getIsSorted() === "asc"
                      ? " ↑"
                      : header.column.getIsSorted() === "desc"
                      ? " ↓"
                      : ""}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={`border-b hover:bg-gray-50 ${
                  selectedRows.has(row.index) ? "bg-blue-50" : ""
                }`}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-3 py-1.5">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
