# Provas e desempenho

- Renomear a navegação e o título da página para **Provas**.
- Separar a página em **Próximas provas** e **Desempenho**, mantendo os cadastros existentes.
- Permitir cadastrar provas ou simulados realizados e editar seus resultados.
- Registrar, para cada matéria, total de questões e acertos; calcular percentual por matéria e resultado geral.
- Salvar os resultados por matéria no banco, com acesso restrito ao próprio usuário e exclusão junto da prova.
- Validar cálculos e persistência com testes e conferir o fluxo no navegador.

## Detalhes técnicos

- Adicionar o tipo da avaliação (`prova` ou `simulado`) às provas.
- Criar resultados por prova e matéria, com validação de valores e regras de acesso por usuário.
- Estender o contexto de estudos para carregar e salvar os resultados sem alterar os demais registros.
