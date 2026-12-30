-- Runs with the caller's rights: only the caller's own documents can match.
create function public.match_library(query extensions.vector(1536), k int default 8)
returns table (document_id uuid, title text, page int, content text, similarity float)
language sql stable security invoker set search_path = public, extensions as $$
  select d.id, d.title, c.page, c.content, 1 - (c.embedding <=> query)
  from public.document_chunks c join public.uploaded_documents d on d.id = c.document_id
  where c.embedding is not null
  order by c.embedding <=> query limit least(k, 12);
$$;
