'use client'; 

import React, { useState, useEffect, useMemo } from 'react';

import { alunoData, alunoJson } from './components/interface';

// Ícone para a área de upload
const UploadIcon = () => (
  <svg className="w-12 h-12 mx-auto text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Componente para a tela inicial de upload de arquivo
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

export default function Main() {
  const [dadosJson, setDadosJson] = useState<alunoJson[] | null>(null); //dados brutos no arquivo json
  const [alunoData, setAlunoData] = useState<alunoData[]>([]); // dados tratados para a aplicação de filtros
  const [erro, setErro] = useState<string>('');  //em caso de ocorrencia de algum erro
  const [search, setSearch] = useState<string>(''); // armazena o que está a ser escrito para busca por nome e ultimo nome
  const [notaSearch, setNotaSearch] = useState<string>(''); // armazena a nota que sera utilizada como parametro para filtragem
  const [faltasSearch, setFaltasSearch] = useState<string>(''); //armazena o valor de falta que será utilzado para filtragem
  const [notaOperator, setNotaOperator] = useState('>='); //armazena o tipo de verificação >= <= = para as notas
  const [faltasOperator, setFaltasOperator] = useState('<='); //armazena o tipo de verificação >= <= = para as faltas
  const [currentPage, setCurrentPage] = useState<number>(1); //armazena a pagina atual
  const [pageInputValue, setPageInputValue] = useState<string>('1'); //armazena o que for digitado na caixa de entrada da seleção de paginas

  //numero de itens contidos em uma pagina para a realização da paginação
  const ITENS_PER_PAGE = 5;

  //recebe o arquivo e realiza o tratamento dos dados recebidos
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

    //reseta todos as variaveis de uso e estado para o padão 
  const handleReset = () => {
    setDadosJson(null);
    setAlunoData([]);
    setErro('');
    setSearch('');
    setNotaSearch('');
    setFaltasSearch('');
    setNotaOperator('>='); // Reseta o operador de nota
    setFaltasOperator('<='); // Reseta o operador de faltas
    setCurrentPage(1);
    setPageInputValue('1');
  };

  useEffect(() => {

    //verifica se tem dados e caso tenham dados realiza o tratamento desdes dados para que possam passar por um filtro
    if (dadosJson) {
      const dadosProcessados = dadosJson.map((alunoJson) => {
        const media = ((alunoJson.nota_1 ?? 0) + (alunoJson.nota_2 ?? 0) + (alunoJson.nota_3 ?? 0) + (alunoJson.nota_4 ?? 0)) / 4;
        const situacao: 'Aprovado' | 'Reprovado' = (media >= 7 && (alunoJson.faltas ?? 0) <= 7) ? 'Aprovado' : 'Reprovado';
        let motivo = '';
        if (situacao === 'Reprovado') {
          const mediaInsuficiente = media < 7;
          const excessoFaltas = (alunoJson.faltas ?? 0) > 7;
          if (mediaInsuficiente && excessoFaltas) motivo = "Média e Faltas";
          else if (mediaInsuficiente) motivo = "Média Insuficiente";
          else if (excessoFaltas) motivo = "Excesso de Faltas";
        }
        return {
          id: alunoJson.id ?? 0,
          primeiro_nome: alunoJson.primeiro_nome ?? '',
          ultimo_nome: alunoJson.ultimo_nome ?? '',
          media: parseFloat(media.toFixed(2)),
          nota_1: alunoJson.nota_1 ?? 0,
          faltas: alunoJson.faltas ?? 0,
          situacao: situacao,
          motivo: motivo,
        };
      });
      setAlunoData(dadosProcessados);
    }
  }, [dadosJson]);

  useEffect(() => {

    //a cada alteração reinicia o valor da pagina atual para 1
    setCurrentPage(1);
  }, [search, notaSearch, faltasSearch, notaOperator, faltasOperator]);

  useEffect(() => {

    //reinicia o valor na caixa de texto para 1
    setPageInputValue(currentPage.toString());
  }, [currentPage]);

  const alunos_filtrados = useMemo(() => {

    //realiza a filtragem dos alunos
    return alunoData.filter((aluno) => {
      const nomeMatch = search === '' || `${aluno.primeiro_nome} ${aluno.ultimo_nome}`.toLowerCase().includes(search.toLowerCase());
      
      const notaValue = parseFloat(notaSearch);
      let notaMatch = true;

      //realiza a filtragem por nota apenas se o valor que for passado for um numero
      if (notaSearch !== '' && !isNaN(notaValue)) {
        switch (notaOperator) {
          case '>=': notaMatch = aluno.media >= notaValue; break;
          case '<=': notaMatch = aluno.media <= notaValue; break;
          // CORREÇÃO: Compara o valor com precisão de duas casas decimais
          case '==': 
            const roundedMedia = Math.round(aluno.media * 100) / 100;
            const roundedValue = Math.round(notaValue * 100) / 100;
            notaMatch = roundedMedia === roundedValue;
            break;
        }
      }
      
      const faltasValue = parseInt(faltasSearch, 10);
      let faltasMatch = true;

      //realiza a filtragem por faltas apenas se o valor passado for um numero
      if (faltasSearch !== '' && !isNaN(faltasValue)) {
        switch (faltasOperator) {
          case '>=': faltasMatch = aluno.faltas >= faltasValue; break;
          case '<=': faltasMatch = aluno.faltas <= faltasValue; break;
          case '==': faltasMatch = aluno.faltas == faltasValue; break;
        }
      }
      
      return nomeMatch && notaMatch && faltasMatch;
    });
  }, [alunoData, search, notaSearch, faltasSearch, notaOperator, faltasOperator]);

  // calcula o numero total de paginas e alem de atribuir os alunos para cada pagina automaticamente
  const totalPages = Math.ceil(alunos_filtrados.length / ITENS_PER_PAGE);
  const paginatedAlunos = alunos_filtrados.slice((currentPage - 1) * ITENS_PER_PAGE, currentPage * ITENS_PER_PAGE);

  //caso tenha mais que 7 paginas, exibe apenas as 3 primeiras, as 3 ultimas e insere a caixa de inserção
  const getPaginationItems = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    return [1, 2, 3, '...', totalPages - 2, totalPages - 1, totalPages];
  }, [totalPages]);

  return (
    <div className="bg-gray-900 min-h-screen text-white font-sans flex items-center justify-center p-4 sm:p-6 lg:p-8">
      {alunoData.length === 0 ? (
        <FileUploader onFileSelect={handleLeituraArquivo} error={erro} />
      ) : (
        <div className="w-full max-w-5xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-4xl font-bold">Painel de Alunos</h1>
            <button 
              onClick={handleReset}
              className="flex items-center space-x-2 bg-gray-700 hover:bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-300"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 110 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
              </svg>
              <span>Trocar Arquivo</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="relative md:col-span-1">
              <input
                type="text"
                placeholder="Pesquisar por nome..."
                className="w-full p-3 pl-10 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <svg className="w-5 h-5 absolute top-1/2 left-3 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </div>
            <div className="flex items-center bg-gray-800 border border-gray-700 rounded-lg focus-within:ring-2 focus-within:ring-indigo-500">
              <select value={notaOperator} onChange={(e) => setNotaOperator(e.target.value)} className="bg-gray-800 text-white p-3 border-r border-gray-700 rounded-l-lg appearance-none focus:outline-none">
                <option value=">=">≥</option>
                <option value="<=">≤</option>
                <option value="==">=</option>
              </select>
              <input type="number" placeholder="Média" className="w-full p-3 bg-gray-800 rounded-r-lg focus:outline-none" value={notaSearch} onChange={(e) => setNotaSearch(e.target.value)}/>
            </div>
            <div className="flex items-center bg-gray-800 border border-gray-700 rounded-lg focus-within:ring-2 focus-within:ring-indigo-500">
              <select value={faltasOperator} onChange={(e) => setFaltasOperator(e.target.value)} className="bg-gray-800 text-white p-3 border-r border-gray-700 rounded-l-lg appearance-none focus:outline-none">
                <option value="<=">≤</option>
                <option value=">=">≥</option>
                <option value="==">=</option>
              </select>
              <input type="number" placeholder="Faltas" className="w-full p-3 bg-gray-800 rounded-r-lg focus:outline-none" value={faltasSearch} onChange={(e) => setFaltasSearch(e.target.value)}/>
            </div>
          </div>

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

          {totalPages > 1 && (
            <div className="flex justify-center items-center mt-8 space-x-2">
              {getPaginationItems.map((item, index) => {
                if (typeof item === 'string') {
                  return (
                    <input
                      key={`page-input-${index}`}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={pageInputValue}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value === '' || /^[0-9]+$/.test(value)) {
                          setPageInputValue(value);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const page = parseInt(pageInputValue, 10);
                          if (!isNaN(page) && page >= 1 && page <= totalPages) {
                            setCurrentPage(page);
                          } else {
                            setPageInputValue(currentPage.toString());
                          }
                        }
                      }}
                      onBlur={() => {
                          const page = parseInt(pageInputValue, 10);
                          if(isNaN(page) || page < 1 || page > totalPages) {
                              setPageInputValue(currentPage.toString());
                          }
                      }}
                      className="w-16 p-2 text-center bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  );
                }
                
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