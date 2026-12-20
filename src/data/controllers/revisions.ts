import type { ControllerId, ControllerRevision } from '../../types/cnc';

export const CONTROLLER_REVISIONS: Record<ControllerId, ControllerRevision> = {
  'fanuc-0i-tf-plus': {
    id: 'fanuc-0i-tf-plus',
    familyId: 'fanuc-0i-lathe',
    name: 'FANUC 0i-TF Plus',
    shortName: '0i-TF Plus',
    summary:
      'Основная подтверждённая модификация Этапа 1. Проверены сдвиги печатных/PDF-страниц по трём русскоязычным томам.',
    manuals: {
      'B-64694RU-1/01': {
        id: 'B-64694RU-1/01',
        title: 'Руководство по эксплуатации, токарная система',
        pdfOffset: 16,
        verifiedInStage1: true,
      },
      'B-64694RU/01': {
        id: 'B-64694RU/01',
        title: 'Общее руководство по эксплуатации, ч.1',
        pdfOffset: 32,
        verifiedInStage1: true,
      },
      'B-64700RU/01': {
        id: 'B-64700RU/01',
        title: 'Руководство по параметрам',
        pdfOffset: 12,
        verifiedInStage1: true,
      },
    },
    revisionNotes: [
      'Сдвиг страниц постоянный: токарное +16, параметры +12, общее ч.1 +32.',
      'Параметр 19631 («Функция смещения рабочей кромки») упомянут в B-64700RU/01, но описания функции в комплекте 0i-F Plus нет.',
    ],
    parameterDeltas: {},
  },
  'fanuc-0i-tf': {
    id: 'fanuc-0i-tf',
    familyId: 'fanuc-0i-lathe',
    name: 'FANUC 0i-TF (без Plus)',
    shortName: '0i-TF',
    summary:
      'Базовая серия 0i-F без расширений Plus. Ядро G-кодов и параметров совпадает с 0i-TF Plus; точные номера страниц и дельта-отличия будут подгружены из PDF серии 0i-F.',
    manuals: {
      'B-64694RU-1/01': {
        id: 'B-64694RU-1/01',
        title: 'Токарная система (нужен PDF серии 0i-TF для точных страниц)',
        pdfOffset: null,
        verifiedInStage1: false,
      },
      'B-64694RU/01': {
        id: 'B-64694RU/01',
        title: 'Общее руководство (нужен PDF серии 0i-TF)',
        pdfOffset: null,
        verifiedInStage1: false,
      },
      'B-64700RU/01': {
        id: 'B-64700RU/01',
        title: 'Параметры (нужен PDF серии 0i-TF)',
        pdfOffset: null,
        verifiedInStage1: false,
      },
    },
    revisionNotes: [
      'G40–G42, G70–G76, G96/G97 и основные параметры 5000/5100/3400 серий совпадают с 0i-TF Plus.',
      'Точные печатные и PDF-страницы отличаются от комплекта 0i-TF Plus и будут добавлены в дельта-слой после вычитки PDF 0i-TF.',
    ],
    parameterDeltas: {
      '19625': 'Проверить наличие и диапазон (3–8) в руководстве по параметрам конкретной ревизии 0i-TF.',
    },
  },
  'fanuc-0i-td': {
    id: 'fanuc-0i-td',
    familyId: 'fanuc-0i-lathe',
    name: 'FANUC 0i-TD',
    shortName: '0i-TD',
    summary:
      'Предыдущее поколение серии 0i-D. Основная геометрия и циклы те же, но номера томов (B-64304RU / B-64310RU), сдвиги страниц и часть битов предчтения/обхода отличаются.',
    manuals: {
      'B-64694RU-1/01': {
        id: 'B-64694RU-1/01',
        title: 'Аналог для 0i-TD (ожидает PDF B-64304RU)',
        pdfOffset: null,
        verifiedInStage1: false,
      },
      'B-64694RU/01': {
        id: 'B-64694RU/01',
        title: 'Общее руководство 0i-TD (ожидает PDF)',
        pdfOffset: null,
        verifiedInStage1: false,
      },
      'B-64700RU/01': {
        id: 'B-64700RU/01',
        title: 'Параметры 0i-TD (ожидает PDF B-64310RU)',
        pdfOffset: null,
        verifiedInStage1: false,
      },
    },
    revisionNotes: [
      'Номера страниц и коды комплектов (B-64304/B-64310) отличаются от 0i-TF Plus — показаны ссылки на базу 0i-TF Plus с пометкой сверки.',
      'Параметры 19607 / 19625 требуют обязательной сверки по мануалу параметров 0i-TD (часть опций обхода и предчтения отличалась в 0i-D).',
    ],
    parameterDeltas: {
      '19607': 'На 0i-TD проверить наличие битов CAV/NAA/NAG/CCC по B-64310RU.',
      '19625': 'На 0i-TD проверить поддержку расширенного окна предчтения до 8 кадров.',
    },
  },
};

export const CONTROLLER_LIST: ControllerRevision[] = Object.values(CONTROLLER_REVISIONS);
