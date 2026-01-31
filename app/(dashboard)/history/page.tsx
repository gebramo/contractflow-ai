export default function HistoryPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-gray-900">Historico de Operacoes</h2>
      <p className="text-sm text-gray-500">
        O historico sera populado conforme voce gerar contratos e extrair PDFs.
      </p>

      <div className="rounded-lg border bg-white p-8 text-center">
        <p className="text-gray-400">Nenhuma operacao registrada ainda.</p>
      </div>
    </div>
  );
}
