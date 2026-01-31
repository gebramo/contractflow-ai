export interface DadosContratuais {
  RAZAO_SOCIAL?: string;
  NOME_FANTASIA?: string;
  CNPJ?: string;
  CPF?: string;
  INSCRICAO_ESTADUAL?: string;
  INSCRICAO_MUNICIPAL?: string;
  ENDERECO?: string;
  NUMERO?: string;
  COMPLEMENTO?: string;
  BAIRRO?: string;
  CIDADE?: string;
  ESTADO?: string;
  CEP?: string;
  REPRESENTANTE_NOME?: string;
  REPRESENTANTE_CPF?: string;
  REPRESENTANTE_RG?: string;
  REPRESENTANTE_CARGO?: string;
  DATA_CONTRATO?: string;
  VALOR_CONTRATO?: string;
  NUMERO_CONTRATO?: string;
}

export interface CamposExtraidos extends DadosContratuais {
  _confianca?: Record<string, number>;
  _fonte?: string;
  [key: string]: string | Record<string, number> | undefined;
}

export interface ContratoGerado {
  arquivo: Blob;
  nomeArquivo: string;
  camposPreenchidos: string[];
  camposNaoEncontrados: string[];
  timestamp: Date;
}
