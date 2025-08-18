
export interface alunoJson {
  id: number;
  primeiro_nome: string;
  ultimo_nome: string;
  nota_1: number;
  nota_2: number;
  nota_3: number;
  nota_4: number;
  faltas: number;
}

export interface alunoData {
  id: number;
  primeiro_nome: string;
  ultimo_nome: string;
  media: number;
  faltas: number;
  situacao: 'Aprovado' | 'Reprovado';
  motivo: string;
}
