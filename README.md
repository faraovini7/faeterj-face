# FaceCheck

Sistema de reconhecimento facial acadêmico da FAETERJ Barra Mansa. No check-in, a biometria identifica o aluno e a grade do curso de Sistemas para Internet informa a aula daquele dia e horário, no fuso de Barra Mansa.

Ao abrir o site, ou o ícone do FaceCheck, a primeira tela pede login e senha. O acesso de demonstração é login `faeterj` e senha `facecheck`. Depois do login, a página inicial mostra o símbolo do FaceCheck, com o rosto em circuito e a marca, sobre o fundo claro, e o nome da FAETERJ Barra Mansa no centro.

O cartão do aluno mostra:

- nome
- período que está cursando e o módulo da matriz
- idade, calculada pela data de nascimento
- disciplina, sala e horário da grade no momento do check-in
- docente, quando a disciplina já tem professor definido. O nome também aparece na grade e no calendário do acompanhamento

Se o check-in acontece depois do horário de início da aula, o cartão exibe a mensagem de atraso, com os minutos de diferença. A chegada no minuto do início, ou até 15 minutos antes, entra no horário. Fora da janela da aula, o aluno é identificado, mas a presença não é lançada.

## Como rodar

```bash
npm install
npm run dev
```

Abra [http://127.0.0.1:43123](http://127.0.0.1:43123).

Os testes da grade, da idade e da comparação biométrica rodam com `npm test`.

## Uso

1. Em **Alunos**, cadastre nome, matrícula, e-mail, nascimento e período.
2. Capture a biometria pela câmera (três amostras) ou por uma foto com um único rosto.
3. Em **Check-in**, a leitura reconhece o aluno e mostra a aula da grade. O atraso aparece quando a entrada passa do início.
4. Em **Grade**, a matriz oficial do curso está organizada nos blocos noturnos 19:00–20:40 e 20:50–22:30.
5. Em **Presenças**, o dashboard do check-in mostra cartões flutuantes, o fluxo diário, a composição entre horário e atraso e o extrato. Período, dia e busca recortam a lista, e cada registro abre o detalhe da entrada.
6. Em **Acompanhamento**, a base do aluno reúne frequência, notas e calendário. Dia com presença fica verde, dia com falta fica vermelho, e as provas e entregas do período aparecem na data. A frequência avisa se está dentro dos 75% ou se a falta já não tem volta. A média avisa quando a matéria está dentro de 6,0 e, quando não está, quantos pontos faltam.

Alunos, presenças, notas, feriados, provas e entregas ficam juntos em `data/academico.json`, a base da instituição neste sistema. Os modelos de detecção ficam em `public/models`, a marca do FaceCheck em `public/logo-facecheck.jpg` e a silhueta da FAETERJ em `public/logo-faeterj.png`.

As disciplinas seguem a matriz publicada pela FAETERJ Barra Mansa. Os dias e salas organizam essa matriz nos dois blocos do turno noturno, porque a instituição não publica o horário semanal aula a aula.
