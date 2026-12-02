/**
 * Fonte única do conteúdo do README do perfil (github.com/destypc).
 *
 * Nenhum SVG tem texto fixo: mudou um projeto, um texto ou uma tecnologia?
 * Edite aqui e rode `npm run build` — o gerador refaz os SVGs em assets/, o
 * README.md e o preview.html. Trocou um print ou a foto do GitHub? Rode antes
 * `npm run images`.
 *
 * Mesmo sistema visual do README da LZdev (LZdevelopers/.github).
 */

export const me = {
  name: 'Enzo Pontes do Nascimento',
  short: 'Enzo Pontes',
  login: 'destypc',
  role: 'Desenvolvedor Full Stack',
  location: 'Paraná, Brasil',
  email: 'enzopontesdonascimento@gmail.com',
  portfolio: 'https://destypc.github.io/Portfolio-Enzo/',
}

/**
 * Onde o GitHub busca as imagens. URL absoluta: é o formato que funciona em
 * qualquer lugar em que o README for renderizado.
 */
export const assetsBase = `https://raw.githubusercontent.com/${me.login}/${me.login}/main/assets`

/* -------------------------------------------------------------------------- */
/*  HERO — nome, frases que se digitam sozinhas e o "sobre mim" em código     */
/* -------------------------------------------------------------------------- */
export const hero = {
  eyebrow: 'Desenvolvedor em formação · Paraná, Brasil',
  /** Cada linha externa é uma linha do título; `accent` = branco pleno. */
  title: [[{ text: 'Enzo Pontes', accent: true }], [{ text: 'do Nascimento.' }]],
  /** Digitadas em sequência, em loop (o antigo typing SVG). */
  typing: ['Desenvolvedor Full Stack', 'Aprendendo · Construindo · Evoluindo', 'Jovem Aprendiz na Gazin Tech', 'Front-end + Back-end'],
  subtitle: ['Do front-end ao banco de dados: sites e sistemas', 'web feitos do zero, uma linha de código por vez.'],
  /** O "Sobre mim" como um arquivo aberto no editor. */
  file: 'sobre-mim.ts',
  quote: ['"Todo programador é um artista.', ' O código é sua tela."'],
  variable: 'enzo',
  fields: [
    ['cargo', 'Jovem Aprendiz de TI'],
    ['empresa', 'Gazin Tech'],
    ['time', 'LZdev'],
    ['local', 'Paraná, Brasil'],
    ['foco', ['Front-end', 'Back-end']],
    ['rumo', 'Full Stack'],
  ],
}

/** Parágrafo em texto puro logo abaixo do hero (indexável e acessível). */
export const intro =
  'Olá! Sou o **Enzo Pontes do Nascimento**, desenvolvedor em formação no Paraná. Hoje sou **Jovem Aprendiz de TI na Gazin Tech** e desenvolvedor full stack na **[LZdev](https://lzdev.com.br)** — atuando no front-end e no back-end, a caminho do full stack.'

export const links = [
  { id: 'portfolio', icon: 'globe', label: 'Ver portfólio', href: me.portfolio, primary: true },
  { id: 'email', icon: 'mail', label: me.email, href: `mailto:${me.email}` },
  { id: 'lzdev', icon: 'blocks', label: 'lzdev.com.br', href: 'https://lzdev.com.br' },
]

/* -------------------------------------------------------------------------- */
/*  TECNOLOGIAS — as mesmas três colunas do README antigo                     */
/* -------------------------------------------------------------------------- */
export const stack = {
  eyebrow: 'Tecnologias',
  title: 'Com o que eu construo',
  groups: [
    {
      label: 'Linguagens',
      caption: 'A base de tudo que eu escrevo',
      items: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'PHP', 'MySQL'],
    },
    {
      label: 'Frameworks e bibliotecas',
      caption: 'Para entregar mais rápido e melhor',
      items: ['React', 'Node.js', 'Laravel', 'Bootstrap', 'Tailwind CSS'],
    },
    {
      label: 'Ferramentas',
      caption: 'O dia a dia do código',
      items: ['Git', 'GitHub', 'Composer', 'VS Code', 'GIMP'],
    },
  ],
}

/* -------------------------------------------------------------------------- */
/*  ATIVIDADE — cabeçalho; o streak e a cobrinha vêm de serviços ao vivo      */
/* -------------------------------------------------------------------------- */
export const activity = {
  eyebrow: 'Atividade',
  title: 'Constância que vira código',
  subtitle: 'Sequência de contribuições e o ano inteiro de commits — atualizados sozinhos.',
}

/* -------------------------------------------------------------------------- */
/*  PROJETOS — um cartão por linha, print do site alternando de lado          */
/*  `logo`: images/logo-<logo>.png (ou `mono`: letra) · `screen`: screen-*    */
/* -------------------------------------------------------------------------- */
export const projects = {
  eyebrow: 'Projetos',
  title: 'O que eu já coloquei no ar',
  subtitle: 'Do site da empresa à ferramenta pública — tudo em produção, em uso de verdade.',
  items: [
    {
      id: 'lzdev',
      name: 'LZdev',
      logo: 'lzdev',
      screen: 'lzdev-website',
      text: [
        'Site da LZdev, a software house em que sou',
        'dev full stack: página única focada em conversão,',
        'com dashboard em 3D montado só com CSS e SVG',
        'e nenhuma biblioteca de animação.',
      ],
      stack: ['React', 'Vite', 'Tailwind CSS'],
      url: 'https://lzdev.com.br',
      urlLabel: 'lzdev.com.br',
    },
    {
      id: 'global-time',
      name: 'GlobalTime',
      logo: 'global-time',
      screen: 'global-time',
      text: [
        'Hora certa sincronizada, relógio mundial,',
        'conversor de fusos, Pomodoro, alarme e calendário',
        'com feriados — em 13 idiomas, tema claro e',
        'escuro e 100% responsivo.',
      ],
      stack: ['HTML', 'CSS', 'JavaScript'],
      url: 'https://global-time.lzdev.com.br',
      urlLabel: 'global-time.lzdev.com.br',
    },
    {
      id: 'portfolio',
      name: 'Portfólio Pessoal',
      mono: 'E.',
      screen: 'portfolio-enzo',
      text: [
        'Meu portfólio: sobre mim, jornada, projetos,',
        'skills e contato, com troca de idioma e tema',
        'claro e escuro — feito do zero com HTML, CSS',
        'e JavaScript.',
      ],
      stack: ['HTML', 'CSS', 'JavaScript'],
      url: me.portfolio,
      urlLabel: 'destypc.github.io/Portfolio-Enzo',
    },
  ],
}

/* -------------------------------------------------------------------------- */
/*  CONTATO — fecha a página                                                  */
/* -------------------------------------------------------------------------- */
export const cta = {
  eyebrow: 'Contato',
  title: [[{ text: 'Sempre aberto a novos' }], [{ text: 'projetos e ' }, { text: 'parcerias.', accent: true }]],
  text: 'Oportunidade, freela ou só um papo sobre código — bora trocar uma ideia!',
  button: 'Mandar um e-mail',
  href: `mailto:${me.email}`,
}

export const footer = `${me.name} · ${me.role} em formação · ${me.location} · Obrigado pela visita!`
