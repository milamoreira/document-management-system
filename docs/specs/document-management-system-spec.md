# Especificação Completa - Document Management System (DMS)

## 1. Objetivo

Entregar um sistema web simples para gestão de documentos por usuário, permitindo upload, listagem e download de arquivos com armazenamento local no backend.

## 2. Escopo

### Dentro do escopo

- Upload de documentos via interface web
- Listagem de documentos enviados
- Download de documentos por identificador
- Associação de documento a um usuário (gestão simples)
- Armazenamento de arquivos no filesystem local em `backend/storage`
- Persistência de metadados em memória (fase atual)

### Fora do escopo

- Armazenamento em nuvem (S3, GCS, Azure Blob, etc.)
- Banco de dados relacional ou NoSQL nesta fase
- Versionamento de documentos
- Controle avançado de permissões (RBAC/ACL)
- OCR, indexação de conteúdo e busca textual

## 3. Contexto e restrições técnicas

### Stack

- Backend: Node.js + Express (CommonJS)
- Frontend: React + Vite (ESM)
- Upload: multer com `diskStorage`
- Testes backend: `node:test`

### Restrições obrigatórias

- Arquivos devem ser gravados localmente em `backend/storage`.
- Upload deve usar `multer` com estratégia `diskStorage`.
- Metadados devem permanecer em memória nesta etapa (sem DB).
- Arquitetura backend deve seguir fluxo: `routes -> controllers -> services -> repositories`.
- Configuração via variáveis de ambiente, conforme 12-Factor App.

## 4. Requisitos funcionais

| ID | Requisito | Prioridade |
| --- | --- | --- |
| RF-01 | O sistema deve permitir upload de um documento em formato `multipart/form-data`. | Alta |
| RF-02 | O sistema deve registrar metadados do documento após upload bem-sucedido. | Alta |
| RF-03 | O sistema deve listar documentos cadastrados, com seus metadados essenciais. | Alta |
| RF-04 | O sistema deve permitir download de documento pelo `id`. | Alta |
| RF-05 | O sistema deve associar cada documento a um identificador simples de usuário (`owner`). | Média |
| RF-06 | O sistema deve retornar erros padronizados para entradas inválidas e recursos inexistentes. | Alta |
| RF-07 | O sistema deve expor endpoint de saúde (`/health`). | Média |

## 5. Regras de negócio

| ID | Regra |
| --- | --- |
| RN-01 | Upload sem arquivo deve falhar com erro de validação. |
| RN-02 | Download de `id` inexistente deve retornar "não encontrado". |
| RN-03 | O `owner` deve ser informado no upload (por header ou campo textual) e armazenado no metadado. |
| RN-04 | O `id` do documento deve ser único no escopo da aplicação em execução. |
| RN-05 | A listagem deve refletir apenas o estado em memória da instância atual. Reinício do backend limpa metadados. |

## 6. Requisitos não funcionais

| ID | Requisito |
| --- | --- |
| RNF-01 | Arquivos gravados no disco local com `multer.diskStorage`. |
| RNF-02 | Metadados mantidos em estrutura em memória (ex.: array/map em repositório). |
| RNF-03 | Código organizado por camadas da Clean Architecture simples. |
| RNF-04 | Funções pequenas, legíveis e com responsabilidade única (SOLID/KISS). |
| RNF-05 | Configuração por variáveis de ambiente (`PORT`, pasta de storage, limite de upload, etc.). |
| RNF-06 | Endpoints devem responder em JSON para sucessos (exceto binário de download) e erros. |
| RNF-07 | Cobertura mínima de testes de fluxo feliz e principais falhas dos endpoints críticos. |

## 7. Arquitetura (Clean Architecture simples)

### Camadas e responsabilidades

- `routes/`
  - Define rotas HTTP e middlewares.
  - Não contém regra de negócio.
- `controllers/`
  - Interpreta entrada HTTP.
  - Faz validações básicas de formato/presença.
  - Traduz resposta de serviço para HTTP status/body.
- `services/`
  - Implementa regras de negócio (upload, listagem, download).
  - Orquestra repositórios e políticas de validação.
- `repositories/`
  - Persiste/recupera metadados em memória.
  - Resolve caminho físico dos arquivos locais.

### Dependências permitidas

- `routes` depende de `controllers`.
- `controllers` depende de `services`.
- `services` depende de `repositories`.
- `repositories` não depende das camadas externas.

## 8. Modelo de dados

### Entidade: DocumentMetadata

| Campo | Tipo | Obrigatório | Exposição API | Descrição |
| --- | --- | --- | --- | --- |
| id | string | Sim | Sim | Identificador único do documento. |
| originalName | string | Sim | Sim | Nome original enviado pelo cliente. |
| storedName | string | Sim | Não (opcional) | Nome gravado no filesystem local. |
| mimeType | string | Sim | Sim | Tipo MIME do arquivo. |
| size | number | Sim | Sim | Tamanho em bytes. |
| uploadedAt | string (ISO 8601) | Sim | Sim | Data/hora de upload em UTC. |
| owner | string | Sim | Sim | Identificador simples do usuário dono. |
| storagePath | string | Sim | Não | Caminho absoluto/relativo no backend para o arquivo. |

### Estrutura de persistência em memória

- Recomendado: `Map<string, DocumentMetadata>` para acesso por `id`.
- Alternativa simples: array com busca linear (aceitável para baixa escala).

## 9. Contratos de API

Observação: no frontend, as chamadas devem usar prefixo `/api` por causa do proxy do Vite. No backend, as rotas reais são sem prefixo.

### 9.1 Health Check

`GET /health`

- Objetivo: verificar disponibilidade da API.

Resposta `200`:

```json
{
  "status": "ok"
}
```

### 9.2 Upload de documento

`POST /upload`

#### Request

- Content-Type: `multipart/form-data`
- Campo de arquivo: `file`
- Dono do documento:
  - Preferencial: header `x-owner-id`
  - Alternativa: campo textual `owner` no multipart

#### Regras de validação

- `file` é obrigatório.
- `owner` é obrigatório.
- Limite de tamanho pode ser configurado por ambiente.

#### Response de sucesso

Status `201 Created`

```json
{
  "id": "doc_01K2ABCDEF",
  "originalName": "contrato.pdf",
  "mimeType": "application/pdf",
  "size": 245678,
  "uploadedAt": "2026-08-05T14:40:12.123Z",
  "owner": "user-123"
}
```

#### Erros

- `400 Bad Request` (arquivo ausente, owner ausente, payload inválido)
- `413 Payload Too Large` (arquivo acima do limite)
- `500 Internal Server Error` (falha inesperada)

Exemplo `400`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Arquivo e owner são obrigatórios."
  }
}
```

### 9.3 Listagem de documentos

`GET /documents`

#### Request

- Sem corpo.
- Opcional (futuro simples): filtro por owner via query `?owner=user-123`.

#### Response de sucesso

Status `200 OK`

```json
[
  {
    "id": "doc_01K2ABCDEF",
    "originalName": "contrato.pdf",
    "mimeType": "application/pdf",
    "size": 245678,
    "uploadedAt": "2026-08-05T14:40:12.123Z",
    "owner": "user-123"
  }
]
```

#### Erros

- `500 Internal Server Error`

### 9.4 Download de documento

`GET /documents/:id/download`

#### Request

- Path param obrigatório: `id`.

#### Response de sucesso

Status `200 OK`

- Body: conteúdo binário do arquivo.
- Headers esperados:
  - `Content-Type`: tipo MIME salvo no metadado
  - `Content-Disposition`: `attachment; filename="<originalName>"`

#### Erros

- `404 Not Found` (`id` inexistente ou arquivo indisponível)
- `400 Bad Request` (`id` inválido)
- `500 Internal Server Error`

Exemplo `404`:

```json
{
  "error": {
    "code": "DOCUMENT_NOT_FOUND",
    "message": "Documento não encontrado."
  }
}
```

## 10. Estrutura de pastas alvo (backend)

```text
backend/src/
  app.js
  routes/
    documentRoutes.js
  controllers/
    documentController.js
  services/
    documentService.js
  repositories/
    documentRepository.js
backend/storage/
```

## 11. Variáveis de ambiente

| Variável | Obrigatória | Default | Descrição |
| --- | --- | --- | --- |
| PORT | Não | 3000 | Porta do backend. |
| STORAGE_DIR | Não | `backend/storage` | Pasta local para arquivos de upload. |
| MAX_FILE_SIZE_BYTES | Não | `10485760` | Limite de upload (10 MB sugerido). |

## 12. Critérios de aceite

| ID | Critério |
| --- | --- |
| CA-01 | `POST /upload` grava arquivo em disco local e retorna metadados com `id`. |
| CA-02 | `GET /documents` retorna documentos enviados durante a execução atual. |
| CA-03 | `GET /documents/:id/download` baixa o mesmo conteúdo enviado no upload. |
| CA-04 | Erros de validação e não encontrado retornam status HTTP corretos e payload padronizado. |
| CA-05 | Organização do backend respeita as quatro camadas e o fluxo de dependência definido. |

## 13. Plano de execução em etapas

### Etapa 1 - Preparação e contratos

- Definir contratos de entrada/saída dos endpoints.
- Definir formato de erro padronizado.
- Configurar variáveis de ambiente e defaults.

Entregáveis:

- Documento de contratos alinhado a esta spec.

### Etapa 2 - Repositório e modelo em memória

- Implementar `documentRepository` com armazenamento de metadados em memória.
- Implementar operações: criar, listar, obter por `id`.

Entregáveis:

- Repositório testável isoladamente.

### Etapa 3 - Serviço de negócio

- Implementar `documentService` com regras RN-01 a RN-05.
- Garantir geração de `id`, timestamp e montagem de metadados.

Entregáveis:

- Serviço cobrindo upload/listagem/download por contrato.

### Etapa 4 - Controller e rotas

- Implementar `documentController` para traduzir HTTP <-> serviço.
- Implementar `documentRoutes` com endpoints `/upload`, `/documents`, `/documents/:id/download`.
- Integrar rotas no `app.js` mantendo `/health`.

Entregáveis:

- API funcional com respostas e status definidos.

### Etapa 5 - Upload local com multer

- Configurar `multer.diskStorage` para salvar no diretório local.
- Configurar limite de tamanho por variável de ambiente.
- Garantir nome de arquivo armazenado com baixa chance de colisão.

Entregáveis:

- Upload gravando arquivos em `backend/storage`.

### Etapa 6 - Testes backend

- Criar testes de integração dos endpoints principais:
  - sucesso de upload
  - falha de upload sem arquivo/owner
  - listagem
  - download existente
  - download inexistente

Entregáveis:

- Suíte `node:test` verde com cenários críticos.

### Etapa 7 - Integração frontend

- Criar serviço de API no frontend usando `/api`.
- Implementar tela simples com upload, listagem e ação de download.

Entregáveis:

- Fluxo ponta a ponta funcionando localmente.

### Etapa 8 - Hardening mínimo

- Revisar mensagens de erro e validações de borda.
- Revisar logs mínimos para diagnóstico.
- Revisar aderência a SOLID/DRY/KISS/YAGNI.

Entregáveis:

- Versão estável para evolução futura (DB, autenticação, permissões).

## 14. Riscos e mitigação

| Risco | Impacto | Mitigação |
| --- | --- | --- |
| Reinício do backend perde metadados em memória | Médio | Tornar limitação explícita e planejar persistência futura. |
| Crescimento de arquivos locais sem gestão | Médio | Definir política de limpeza/retensão em fase posterior. |
| Divergência entre contrato e implementação | Alto | Validar por testes de integração e revisão de API. |

## 15. Evoluções futuras (fora desta entrega)

- Persistência de metadados em banco de dados.
- Autenticação e autorização por usuário.
- Filtros avançados de listagem e paginação.
- Exclusão e versionamento de documentos.