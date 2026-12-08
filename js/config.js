// Configuração do amigo secreto.
// A config do Firebase para web é pública por natureza (quem protege os dados
// são as regras em firebase/firestore.rules), então pode ficar no repositório.

export const FIREBASE = {
  projectId: '',
  apiKey: '',
};

// Quem participa (aparece na tela de escolha). Os PARES ficam só no Firestore.
export const PARTICIPANTES = ['Isabel', 'Julia', 'Mariana', 'Vitoria'];

// Endereço da API REST do Firestore.
export const FIRESTORE_URL = 'https://firestore.googleapis.com/v1';
