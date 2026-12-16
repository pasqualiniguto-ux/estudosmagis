# Matérias sem tempo previsto no ciclo

- Adicionar uma escolha entre bloco cronometrado e bloco sem duração ao incluir uma matéria.
- Mostrar apenas o tempo acumulado nos blocos sem duração, sem meta ou barra de progresso.
- Fazer o cronômetro desses blocos contar para frente até ser encerrado manualmente.
- Manter edição de tempo, observações, registros e avanço do ciclo funcionando nos blocos atuais.
- Validar persistência e comportamento com testes automatizados e verificar o fluxo no site.

## Detalhes técnicos

- Guardar nos blocos do ciclo se eles têm duração prevista, sem alterar os blocos existentes.
- Permitir duração nula no modelo da interface e adaptar o cronômetro aos dois modos.
- Cobrir inclusão sem duração e reinício do ciclo com testes junto aos testes existentes.
