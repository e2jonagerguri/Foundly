import type { OtherContext } from '@/lib/api';

/** Where "Tjetër" can be picked, in the order shown. */
export const OTHER_PLACES: { key: OtherContext; label: string; hint: string }[] = [
  { key: 'category', label: 'Kategoria “Tjetër”', hint: 'Emrat e sendeve që njerëzit shkruajnë kur nuk gjejnë kategori.' },
  { key: 'city', label: '“Tjetër qytet” te postimi', hint: 'Komunat që zgjidhen jashtë 7 qyteteve kryesore, dhe çka kërkohet pa u gjetur.' },
  { key: 'city_filter', label: '“Tjetër qytet” te kërkimi', hint: 'Komunat që njerëzit filtrojnë.' },
  { key: 'report_reason', label: 'Raportimi i postimit: “Tjetër”', hint: 'Çka shkruajnë kur asnjë arsye nuk përshtatet.' },
  { key: 'person_reason', label: 'Raportimi i personit: “Tjetër”', hint: 'Çka shkruajnë kur raportojnë dikë në bisedë.' },
  { key: 'help_topic', label: 'Ndihma: tema “Tjetër”', hint: 'Vetëm sa herë: mesazhet e ndihmës mbeten private.' },
];
