import { PostWizard } from '@/components/post-wizard';

/** New post: the quick 3-step flow. Editing an existing post uses the full form (/edit/:id). */
export default function PostScreen() {
  return <PostWizard />;
}
