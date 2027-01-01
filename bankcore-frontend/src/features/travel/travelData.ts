import type { MilesEntry, TravelPackage } from './types'

/*
 * Demonstration data. The cities are real; packages, airlines, prices and miles
 * are made up. Photo credits are also listed in CREDITOS.md.
 */

const CC0 = {
  license: 'CC0 1.0',
  licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br',
}
const CC_BY_2 = {
  license: 'CC BY 2.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/2.0/deed.pt-br',
}
const CC_BY_4 = {
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/deed.pt-br',
}

export const travelPackages: TravelPackage[] = [
  {
    slug: 'paris',
    city: 'Paris',
    country: 'França',
    miles: 78_000,
    airline: 'Rotalume Linhas Aéreas',
    nights: 6,
    hotelStars: 4,
    summary: 'Museus, cafés e caminhadas às margens do Sena.',
    description:
      'Seis noites para conhecer Paris sem pressa: manhãs em cafés de bairro, tardes em museus e o fim do dia à beira do Sena, com a Torre Eiffel no horizonte.',
    highlights: ['Passeio de barco pelo Sena', 'Visita guiada a um museu', 'Tarde livre em Montmartre'],
    photo: {
      ...CC_BY_2,
      alt: 'Torre Eiffel vista dos jardins do Trocadéro em um dia de sol',
      author: 'Fred Romero',
      source:
        'https://commons.wikimedia.org/wiki/File:Paris_-_Jardins_du_Trocad%C3%A9ro_%26_Tour_Eiffel_(26804140054).jpg',
    },
  },
  {
    slug: 'santorini',
    city: 'Santorini',
    country: 'Grécia',
    miles: 92_000,
    airline: 'Brisalta Linhas Aéreas',
    nights: 5,
    hotelStars: 5,
    summary: 'Casas brancas, mar Egeu e o pôr do sol em Oia.',
    description:
      'Cinco noites entre vilarejos brancos no alto das falésias. Dias de mar e vinhos da ilha, e fins de tarde reservados para o pôr do sol em Oia.',
    highlights: ['Passeio de barco pela caldeira', 'Degustação de vinhos da ilha', 'Pôr do sol em Oia'],
    photo: {
      ...CC0,
      alt: 'Casas brancas de Oia, em Santorini, diante do mar azul',
      author: 'Mariamichelle',
      source:
        'https://commons.wikimedia.org/wiki/File:Santorini_Oia_Greece_Travel_Summer_Greek_Island.jpg',
    },
  },
  {
    slug: 'nova-york',
    city: 'Nova York',
    country: 'Estados Unidos',
    miles: 64_000,
    airline: 'Ventalto Linhas Aéreas',
    nights: 5,
    hotelStars: 4,
    summary: 'Parques, musicais e a vista de Manhattan do alto.',
    description:
      'Cinco noites no ritmo de Nova York: Central Park pela manhã, bairros e galerias à tarde e um musical para fechar a noite.',
    highlights: ['Noite de musical', 'Mirante em Manhattan', 'Passeio pelo Central Park'],
    photo: {
      ...CC_BY_4,
      alt: 'Prédios do sul de Manhattan vistos da baía de Nova York',
      author: 'Jakub Hałun',
      source:
        'https://commons.wikimedia.org/wiki/File:Manhattan_skyline_from_Upper_New_York_Bay,_20231001_1041_0889.jpg',
    },
  },
  {
    slug: 'maldivas',
    city: 'Maldivas',
    country: 'Oceano Índico',
    miles: 145_000,
    airline: 'Brisalta Linhas Aéreas',
    nights: 7,
    hotelStars: 5,
    summary: 'Bangalô sobre a água e um mar transparente.',
    description:
      'Sete noites em um bangalô sobre a lagoa, com mergulho entre recifes, praias de areia clara e jantares ao ar livre.',
    highlights: ['Bangalô sobre a água', 'Mergulho com snorkel', 'Jantar na praia'],
    photo: {
      ...CC0,
      alt: 'Passarela de madeira até bangalôs sobre o mar das Maldivas',
      author: 'romaneau',
      source:
        'https://commons.wikimedia.org/wiki/File:Maldives_Ile_Beach_Sun_Holiday_Ocean_Nature_Sand.jpg',
    },
  },
  {
    slug: 'roma',
    city: 'Roma',
    country: 'Itália',
    miles: 70_000,
    airline: 'Rotalume Linhas Aéreas',
    nights: 5,
    hotelStars: 4,
    summary: 'História a cada esquina e boa mesa.',
    description:
      'Cinco noites entre ruínas, praças e trattorias. Do Coliseu às ruas de Trastevere, um roteiro para caminhar e comer bem.',
    highlights: ['Visita guiada ao Coliseu', 'Aula de massa fresca', 'Noite em Trastevere'],
    photo: {
      ...CC0,
      alt: 'Coliseu iluminado ao anoitecer, em Roma',
      author: 'Wilfredo Rodríguez',
      source: 'https://commons.wikimedia.org/wiki/File:Colosseum_of_Rome,_Italy.jpg',
    },
  },
  {
    slug: 'dubai',
    city: 'Dubai',
    country: 'Emirados Árabes Unidos',
    miles: 110_000,
    airline: 'Nuvária Linhas Aéreas',
    nights: 6,
    hotelStars: 5,
    summary: 'Arranha-céus, deserto e mercados tradicionais.',
    description:
      'Seis noites entre a cidade e o deserto: mirantes, mercados de especiarias e um jantar sob as estrelas depois do passeio pelas dunas.',
    highlights: ['Passeio pelas dunas', 'Mirante panorâmico', 'Mercados do centro antigo'],
    photo: {
      ...CC0,
      alt: 'Prédios de Dubai iluminados à noite, refletidos na água',
      author: 'Robert Bock',
      source: 'https://commons.wikimedia.org/wiki/File:Dubai_skyline_unsplash.jpg',
    },
  },
  {
    slug: 'toquio',
    city: 'Tóquio',
    country: 'Japão',
    miles: 128_000,
    airline: 'Nuvária Linhas Aéreas',
    nights: 8,
    hotelStars: 4,
    summary: 'Templos, tecnologia e uma cozinha única.',
    description:
      'Oito noites para ver os contrastes de Tóquio: templos silenciosos, cruzamentos iluminados, jardins e balcões de sushi.',
    highlights: ['Cerimônia do chá', 'Roteiro gastronômico', 'Passeio pelo bairro de Asakusa'],
    photo: {
      ...CC_BY_4,
      alt: 'Torre de Tóquio iluminada entre os prédios da cidade à noite',
      author: 'David Kernan',
      source: 'https://commons.wikimedia.org/wiki/File:Tokyo_Tower,_Minato_City.jpg',
    },
  },
  {
    slug: 'londres',
    city: 'Londres',
    country: 'Inglaterra',
    miles: 72_000,
    airline: 'Ventalto Linhas Aéreas',
    nights: 5,
    hotelStars: 4,
    summary: 'Tradição, parques e uma cena cultural intensa.',
    description:
      'Cinco noites entre palácios, mercados e teatros. Tempo para caminhar às margens do Tâmisa e fazer uma pausa para o chá da tarde.',
    highlights: ['Chá da tarde', 'Noite de teatro', 'Passeio às margens do Tâmisa'],
    photo: {
      ...CC_BY_4,
      alt: 'Big Ben e Palácio de Westminster ao anoitecer, em Londres',
      author: 'Grizzlyil',
      source:
        'https://commons.wikimedia.org/wiki/File:Big_Ben_and_the_Palace_of_Westminster_at_Blue_Hour.jpg',
    },
  },
]

export function findPackage(slug?: string): TravelPackage | undefined {
  return travelPackages.find((item) => item.slug === slug)
}

type DemoEntry = Omit<MilesEntry, 'id' | 'date'> & { daysAgo: number }

/** Newest first. Leaves a balance that reaches some packages, but not all of them. */
export const demoEntries: DemoEntry[] = [
  { daysAgo: 18, description: 'Acúmulo mensal', miles: 8_600 },
  { daysAgo: 48, description: 'Acúmulo mensal', miles: 9_400 },
  {
    daysAgo: 62,
    description: 'Resgate: Roma, Itália',
    miles: 70_000,
    reward: { slug: 'roma', code: 'DEMO-7A1C0E' },
  },
  { daysAgo: 78, description: 'Acúmulo mensal', miles: 10_500 },
  { daysAgo: 101, description: 'Acúmulo mensal', miles: 12_900 },
  { daysAgo: 131, description: 'Acúmulo mensal', miles: 8_600 },
  { daysAgo: 140, description: 'Bônus de aniversário', miles: 10_000 },
  { daysAgo: 162, description: 'Acúmulo mensal', miles: 12_100 },
  { daysAgo: 193, description: 'Acúmulo mensal', miles: 9_800 },
  { daysAgo: 223, description: 'Acúmulo mensal', miles: 11_300 },
  { daysAgo: 254, description: 'Acúmulo mensal', miles: 8_700 },
  { daysAgo: 262, description: 'Promoção de milhas em dobro', miles: 15_000 },
  { daysAgo: 284, description: 'Acúmulo mensal', miles: 10_400 },
  { daysAgo: 315, description: 'Acúmulo mensal', miles: 9_200 },
  { daysAgo: 345, description: 'Bônus de boas-vindas', miles: 30_000 },
]

/** Of any other account. */
export const welcomeEntries: DemoEntry[] = [
  { daysAgo: 0, description: 'Bônus de boas-vindas', miles: 75_000 },
]
