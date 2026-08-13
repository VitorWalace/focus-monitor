# 🎯 Focus Monitor

Monitor de foco em tempo real que usa a webcam do seu PC para detectar se você está olhando para o monitor (estudando) ou para baixo (procrastinando/celular) — tudo processado localmente no navegador, sem enviar vídeo para nenhum servidor.

## ✨ Funcionalidades

- 🟢🟡⚫🔴 **Estados em tempo real**: Focado, Distraído, Fora do enquadramento e Alerta
- 👁️ **Detecção de olhar** via [MediaPipe Face Mesh](https://developers.google.com/mediapipe/solutions/vision/face_landmarker), calculando inclinação da cabeça (pitch) e posição da íris
- 🎚️ **Calibração de 2 pontos**: um snapshot olhando pro monitor e outro olhando pra baixo, para ajustar o threshold à sua postura/câmera
- 🔔 **Alertas sonoros** configuráveis quando a distração ultrapassa um tempo limite
- 📊 **Gráfico de sessão** mostrando a timeline de foco x distração
- 📋 **Relatório final** com tempo focado, tempo distraído e número de distrações
- ⚙️ **Configurações**: sensibilidade, tempo mínimo para alertar, volume do alerta

## 🛠️ Stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vitejs.dev/) como build tool
- [Tailwind CSS](https://tailwindcss.com/) para estilos
- [MediaPipe Face Mesh](https://developers.google.com/mediapipe/solutions/vision/face_landmarker) para detecção facial
- [Zustand](https://zustand-demo.pmnd.rs/) para state management
- [Recharts](https://recharts.org/) para os gráficos
- [Oxlint](https://oxc.rs/) como linter

## 🚀 Como rodar

```bash
# instalar dependências
npm install

# rodar em modo dev
npm run dev

# build de produção
npm run build

# preview do build
npm run preview

# lint
npm run lint
```

Abra o app no navegador, permita o acesso à câmera e siga o fluxo de calibração antes de iniciar uma sessão de estudo.

## 🔐 Privacidade

Todo o processamento de vídeo acontece localmente no navegador — nenhum frame da câmera é enviado para servidores externos.

## 📁 Estrutura

```
src/
├── components/   # UI: CameraFeed, FocusIndicator, Dashboard, SessionChart, AlertNotification, SessionReport, Settings
├── hooks/        # useFaceDetection, useAudio
├── store/        # focusStore (Zustand)
├── utils/        # gaze.ts (cálculo de direção do olhar), storage.ts
└── types/        # tipos compartilhados
```
