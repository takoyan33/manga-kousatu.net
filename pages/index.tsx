import Image from 'next/image'
import React from 'react'
import { Navigation } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/react'
import { CategoryList } from 'layouts/components/text'
import { CommonHead, CardPost, TopTitle } from 'layouts/components/ui'
import { useGetOldPostsState, useFetchPostState } from 'layouts/hooks'
import { GetPost } from 'types/post'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

export default function Index() {
  const oldPosts = useGetOldPostsState()
  const posts = useFetchPostState()

  return (
    <div className='m-auto w-11/12 md:w-full'>
      <CommonHead title='Manga Study' />

      {/* おすすめ記事 */}
      <TopTitle title='おすすめ記事' url='/top/recommend' />
      <SwiperSection
        posts={oldPosts.posts}
        loading={oldPosts.loading}
        error={oldPosts.error}
        prevClass='prev-button-recommend'
        nextClass='next-button-recommend'
      />

      {/* 新着記事 */}
      <TopTitle title='新着記事' url='/top/new' />
      <SwiperSection
        posts={posts.posts}
        loading={posts.loading}
        error={posts.error}
        prevClass='prev-button'
        nextClass='next-button'
      />

      {/* 投稿一覧 */}
      <TopTitle title='投稿一覧' url='/top/all' />
      <SwiperSection
        posts={posts.posts}
        loading={posts.loading}
        error={posts.error}
        prevClass='prev-button-all'
        nextClass='next-button-all'
      />

      {/* カテゴリ一覧 */}
      <TopTitle title='カテゴリで探す' />
      <CategoryList />
    </div>
  )
}

function SwiperSection({
  posts,
  loading,
  error,
  prevClass,
  nextClass,
}: {
  posts: GetPost[]
  loading: boolean
  error: Error | null
  prevClass: string
  nextClass: string
}) {
  let emptyMessage = '記事がありません。'
  if (loading) {
    emptyMessage = '読み込み中…'
  } else if (error) {
    emptyMessage = '記事の取得に失敗しました。'
  }
  const breakpoints = {
    0: { slidesPerView: 1.5 },
    768: { slidesPerView: 3.5 },
  }
  return (
    <div className='m-auto flex min-h-[300px] items-center justify-center md:flex-row'>
      <div className={`${prevClass} w-[60px] cursor-pointer`}>
        <Image
          src='/images/prev-arrow.svg'
          width={60}
          height={60}
          className='cursor-pointer'
          alt='戻る'
          quality={20}
        />
      </div>
      <Swiper
        className='m-auto flex flex-col flex-wrap justify-center md:flex-row'
        spaceBetween={10}
        slidesPerView={3.5}
        breakpoints={breakpoints}
        modules={[Navigation]}
        navigation={{ nextEl: `.${nextClass}`, prevEl: `.${prevClass}` }}
        lazyPreloadPrevNext={2}
      >
        {posts.length === 0 ? (
          <p className='my-2 text-center'>{emptyMessage}</p>
        ) : (
          posts.map((post) => (
            <SwiperSlide key={post.id}>
              <CardPost {...post} />
            </SwiperSlide>
          ))
        )}
      </Swiper>
      <div className={`${nextClass} w-[60px] cursor-pointer`}>
        <Image
          src='/images/next-arrow.svg'
          width={60}
          height={60}
          className='cursor-pointer'
          alt='進む'
          quality={20}
        />
      </div>
    </div>
  )
}
