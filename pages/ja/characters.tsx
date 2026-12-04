import { charactersProps } from '@/lib/pageProps';
export { default } from '@/pages/characters';
export const getStaticProps = charactersProps('ja');
