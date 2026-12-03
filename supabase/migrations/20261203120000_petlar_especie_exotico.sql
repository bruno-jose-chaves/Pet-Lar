-- v2.17 · pets exóticos (pássaro, peixe, hamster…): espécie "outro".
-- O bicho em si (calopsita, peixe beta…) fica no campo raca.
alter table public.pets drop constraint if exists pets_especie_check;
alter table public.pets add constraint pets_especie_check check (especie in ('cao', 'gato', 'outro'));
