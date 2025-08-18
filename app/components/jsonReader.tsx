'use client'; 

import React, { useState, useEffect, useMemo } from 'react';

import { alunoData, alunoJson } from './interface';

// --- COMPONENTES DE UI AUXILIARES ---

// Ícone para a área de upload
const UploadIcon = () => (
  <svg className="w-12 h-12 mx-auto text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Componente para a tela inicial de upload
const FileUploader = ({ onFileSelect, error }) => (
  <div className="w-full max-w-2xl mx-auto flex flex-col items-center justify-center bg-gray-800 p-10 rounded-2xl shadow-2xl">
    <h1 className="text-3xl font-bold text-white mb-2">Analisador de Notas</h1>
    <p className="text-gray-400 mb-8">Carregue um arquivo JSON para começar</p>
    <label htmlFor="file-upload" className="relative cursor-pointer w-full rounded-lg border-2 border-dashed border-gray-600 hover:border-indigo-500 transition-colors duration-300 p-8 text-center">
      <UploadIcon />
      <span className="mt-4 block text-lg font-semibold text-gray-300">
        Clique para selecionar ou arraste o arquivo aqui
      </span>
      <span className="mt-1 block text-sm text-gray-500">Apenas arquivos .json</span>
      <input id="file-upload" name="file-upload" type="file" className="sr-only" accept=".json" onChange={onFileSelect} />
    </label>
    {error && <p className="text-red-400 bg-red-900/50 px-4 py-2 mt-6 rounded-md">{error}</p>}
  </div>
);

// --- COMPONENTE PRINCIPAL ---

export default function JsonReader() {
  const [dadosJson, setDadosJson] = useState<alunoJson[] | null>(null);
  const [alunoData, setAlunoData] = useState<alunoData[]>([]);
  const [erro, setErro] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const ITENS_PER_PAGE = 5;

  const handleLeituraArquivo = (event: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = event.target.files?.[0];
    setDadosJson(null);
    setAlunoData([]);
    setErro('');

    if (!arquivo) return;

    if (arquivo.type !== "application/json") {
      setErro("Por favor, selecione um arquivo JSON válido (.json).");
      return;
    }

    const leitor = new FileReader();
    leitor.onload = (e) => {
      try {
        const texto = e.target?.result as string;
        const json = JSON.parse(texto);
        setDadosJson(json);
      } catch (error) {
        setErro(`Erro ao interpretar o arquivo JSON: ${error.message}`);
      }
    };
    leitor.onerror = () => setErro("Ocorreu um erro ao ler o arquivo.");
    leitor.readAsText(arquivo);
  };

  useEffect(() => {
    if (dadosJson) {
      const dadosProcessados = dadosJson.map((alunoJson) => {
        const media = ((alunoJson.nota_1 ?? 0) + (alunoJson.nota_2 ?? 0) + (alunoJson.nota_3 ?? 0) + (alunoJson.nota_4 ?? 0)) / 4;
        const situacao: 'Aprovado' | 'Reprovado' = (media >= 7 && (alunoJson.faltas ?? 0) <= 7) ? 'Aprovado' : 'Reprovado';
        let motivo = '';
        if (situacao === 'Reprovado') {
          const mediaInsuficiente = media < 7;
          const excessoFaltas = (alunoJson.faltas ?? 0) >= 7;
          if (mediaInsuficiente && excessoFaltas) motivo = "Média e Faltas";
          else if (mediaInsuficiente) motivo = "Média Insuficiente";
          else if (excessoFaltas) motivo = "Excesso de Faltas";
        }
        return {
          id: alunoJson.id ?? 0,
          primeiro_nome: alunoJson.primeiro_nome ?? '',
          ultimo_nome: alunoJson.ultimo_nome ?? '',
          media: media,
          faltas: alunoJson.faltas ?? 0,
          situacao: situacao,
          motivo: motivo,
        };
      });
      setAlunoData(dadosProcessados);
    }
  }, [dadosJson]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const alunos_filtrados = useMemo(() => {
    if (!search) return alunoData;
    return alunoData.filter((aluno) =>
      `${aluno.primeiro_nome} ${aluno.ultimo_nome}`.toLowerCase().includes(search.toLowerCase())
    );
  }, [alunoData, search]);

  const totalPages = Math.ceil(alunos_filtrados.length / ITENS_PER_PAGE);
  const paginatedAlunos = alunos_filtrados.slice((currentPage - 1) * ITENS_PER_PAGE, currentPage * ITENS_PER_PAGE);

  // Lógica para criar os itens da paginação
  const getPaginationItems = useMemo(() => {
    if (totalPages <= 7) {
      // Se houver 7 páginas ou menos, mostra todos os botões
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    // Mostra os 3 primeiros, um marcador para o input, e os 3 últimos
    return [
      1, 2, 3,
      '...', 
      totalPages - 2, totalPages - 1, totalPages
    ];
  }, [totalPages]);

  return (
    <div className="bg-gray-900 min-h-screen text-white font-sans flex items-center justify-center p-4 sm:p-6 lg:p-8">
      {alunoData.length === 0 ? (
        <FileUploader onFileSelect={handleLeituraArquivo} error={erro} />
      ) : (
        <div className="w-full max-w-5xl mx-auto">
          <h1 className="text-4xl font-bold text-center mb-8">Painel de Alunos</h1>

          {/* Barra de Pesquisa */}
          <div className="relative mb-8">
            <input
              type="text"
              placeholder="Pesquisar por nome..."
              className="w-full p-4 pl-12 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all duration-300"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <svg className="w-6 h-6 absolute top-1/2 left-4 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>

          {/* Tabela de Alunos */}
          <div className="bg-gray-800 rounded-2xl shadow-2xl overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-gray-900/50">
                <tr>
                  <th className="p-4 font-semibold">Nome Completo</th>
                  <th className="p-4 font-semibold text-center">Média Final</th>
                  <th className="p-4 font-semibold text-center">Faltas</th>
                  <th className="p-4 font-semibold text-center">Situação</th>
                </tr>
              </thead>
              <tbody>
                {paginatedAlunos.map((aluno) => (
                  <tr key={aluno.id} className="border-t border-gray-700 hover:bg-gray-700/50 transition-colors">
                    <td className="p-4 font-medium">{`${aluno.primeiro_nome} ${aluno.ultimo_nome}`}</td>
                    <td className="p-4 text-center text-gray-300">{aluno.media.toFixed(2)}</td>
                    <td className="p-4 text-center text-gray-300">{aluno.faltas}</td>
                    <td className="p-4 text-center">
                      <span className={`px-3 py-1 text-sm font-bold rounded-full ${
                        aluno.situacao === 'Aprovado' 
                        ? 'bg-green-500/20 text-green-300' 
                        : 'bg-red-500/20 text-red-300'
                      }`}>
                        {aluno.situacao}
                      </span>
                      {aluno.motivo && <p className="text-xs text-gray-500 mt-1">{aluno.motivo}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
             {paginatedAlunos.length === 0 && (
                <p className="text-center text-gray-400 py-16">Nenhum aluno encontrado.</p>
             )}
          </div>

          {/* Controles de Paginação (NOVA LÓGICA) */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center mt-8 space-x-2">
              {getPaginationItems.map((item, index) => {
                if (typeof item === 'string') {
                  // Renderiza a caixa de texto para pular para uma página
                  return (
                    <input
                      key={`page-input-${index}`}
                      type="number"
                      min="1"
                      max={totalPages}
                      placeholder="..."
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const page = parseInt(e.currentTarget.value, 10);
                          if (!isNaN(page) && page >= 1 && page <= totalPages) {
                            setCurrentPage(page);
                            e.currentTarget.value = ''; // Limpa o input após o uso
                          }
                        }
                      }}
                      className="w-16 p-2 text-center bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  );
                }
                
                // Renderiza os botões de página
                return (
                  <button
                    key={item}
                    onClick={() => setCurrentPage(item)}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
                      currentPage === item
                        ? 'bg-indigo-600 text-white shadow-lg'
                        : 'bg-gray-700 text-gray-300 hover:bg-indigo-500 hover:text-white'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}