import type { ReactElement } from 'react'

import type { ArticlePreviewItem } from '../ArticleCard'

import { ArticleCard } from '../ArticleCard'
import styles from './styles.module.scss'

interface ArticlePreviewProps {
  articles: Array<ArticlePreviewItem>
}

export const ArticlesPreview = function ArticlesPreview({
  articles,
}: Readonly<ArticlePreviewProps>): ReactElement {
  return (
    <div className={styles.articlesWrapper}>
      {articles.map((article) => (
        <ArticleCard article={article} key={article.id} />
      ))}
    </div>
  )
}
