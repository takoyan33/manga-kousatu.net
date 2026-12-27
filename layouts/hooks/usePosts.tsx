import {
  onSnapshot,
  query,
  orderBy,
  where,
  doc,
  getDoc,
  FirestoreError,
  Query,
} from 'firebase/firestore'
import { useEffect, useState, Dispatch, SetStateAction } from 'react'
import { database } from '../../firebaseConfig'
import { postsRef } from '../../utils/post'
import { GetPost } from 'types/post'

/**
 * 記事取得の状態（読み込み中・エラー含む）
 */
export type PostsState = {
  error: FirestoreError | null
  loading: boolean
  posts: Array<GetPost>
}

const logPostsError = (error: FirestoreError): void => {
  // eslint-disable-next-line no-console
  console.error('記事の取得に失敗しました', error)
}

/**
 * post一覧を読み込み中・エラー状態付きで取得する共通処理
 */
const usePostsState = (postsQuery: Query): PostsState => {
  const [state, setState] = useState<PostsState>({ error: null, loading: true, posts: [] })

  useEffect(() => {
    const unsubscribe = onSnapshot(
      postsQuery,
      (querySnapshot) => {
        const posts = querySnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id } as GetPost))
        setState({ error: null, loading: false, posts })
      },
      (error) => {
        logPostsError(error)
        setState((prev) => ({ error, loading: false, posts: prev.posts }))
      },
    )

    return () => unsubscribe()
    // postsQueryは初回レンダリング時のものを使う（既存hookと同じ挙動）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return state
}

/**
 * 新しいpostを取得（読み込み中・エラー状態付き）
 * @returns PostsState
 */
export const useFetchPostState = (): PostsState => usePostsState(postsRef)

/**
 * 古いpostを取得（読み込み中・エラー状態付き）
 * @returns PostsState
 */
export const useGetOldPostsState = (): PostsState =>
  usePostsState(query(postsRef, orderBy('timestamp', 'asc')))

/**
 * 新しいpostを取得
 * @returns postData
 */
export const useFetchPost = (): Array<GetPost> => useFetchPostState().posts

/**
 * 古いpostを取得
 * @returns oldPostData
 */
export const useGetOldPosts = (): Array<GetPost> => useGetOldPostsState().posts

/**
 * いいね順でpostを取得
 * @returns postData
 */
export const useGetLikePosts = async (
  setPostData: Dispatch<SetStateAction<any>>,
): Promise<void> => {
  const likePost = query(postsRef, orderBy('likes', 'desc'))

  onSnapshot(
    likePost,
    (querySnapshot) => {
      setPostData(querySnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })))
    },
    logPostsError,
  )
}

/**
 * ネタバレ有りでpostを取得
 * @returns postData
 */
export const useGetNetabrePosts = async (
  setPostData: Dispatch<SetStateAction<any>>,
): Promise<void> => {
  const netabarePost = query(postsRef, where('netabare', '==', 'spoil'))

  onSnapshot(
    netabarePost,
    (querySnapshot) => {
      setPostData(querySnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })))
    },
    logPostsError,
  )
}

/**
 * ネタバレなしでpostを取得
 * @returns postData
 */
export const useGetNoNetabrePosts = async (
  setPostData: Dispatch<SetStateAction<any>>,
): Promise<void> => {
  const noNetabarePost = query(postsRef, where('netabare', '==', 'notSpoil'))

  onSnapshot(
    noNetabarePost,
    (querySnapshot) => {
      setPostData(querySnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })))
    },
    logPostsError,
  )
}

/**
 * ユーザーの投稿データを取得
 * @returns postData
 */
export const useGetMyPosts = (myEmail: string): Array<GetPost> => {
  const myPosts = query(postsRef, where('email', '==', myEmail))

  return usePostsState(myPosts).posts
}

/**
 * 自分がいいねした投稿データを取得
 * @returns postData
 */
export const useGetLikedPosts = async (
  setLikedPosts: Dispatch<SetStateAction<any>>,
  myEmail: string,
): Promise<void> => {
  const myLikedPosts = query(postsRef, where('likes_email', 'array-contains', myEmail))

  onSnapshot(
    myLikedPosts,
    (querySnapshot) => {
      setLikedPosts(querySnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })))
    },
    logPostsError,
  )
}

/**
 * 特定のpostを取得
 * @returns postData
 */
export const useGetPost = async (routerId: string): Promise<GetPost | undefined> => {
  try {
    const ref = doc(database, 'posts', routerId)
    const snap = await getDoc(ref)

    const postData = snap.data()

    if (!postData || typeof postData !== 'object') {
      return undefined
    }

    return postData as GetPost
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('記事の取得に失敗しました', error)
    return undefined
  }
}

/**
 * 特定ユーザーのpostsを取得
 * @returns postData
 */
export const useGetUsersPosts = async (
  setPostData: Dispatch<SetStateAction<any>>,
  userId: string,
): Promise<void> => {
  const userPosts = query(postsRef, where('userid', '==', userId))

  onSnapshot(
    userPosts,
    (querySnapshot) => {
      setPostData(querySnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })))
    },
    logPostsError,
  )
}

//同じカテゴリの投稿を取得
// export const categoryPost = async (setSinglePost) => {
//   //firestoreからデータ取得
//   await getDocs(q).then((querySnapshot) => {
//     //コレクションのドキュメントを取得
//     setSinglePost(
//       querySnapshot.docs.map((data) => {
//         //配列なので、mapで展開する
//         return { ...data.data(), id: data.id }
//         //スプレッド構文で展開して、新しい配列を作成
//       }),
//     )
//   })
// }

/**
 * カテゴリの新しい投稿を取得（自分の記事以外）
 * @returns postData
 */
export const useGetCategoryPosts = async (
  setPostData,
  postCategory: string,
  routerid: string,
): Promise<void> => {
  const categoryPosts = query(
    postsRef,
    where('category', '==', postCategory),
    where('id', '!=', routerid),
  )

  onSnapshot(
    categoryPosts,
    (querySnapshot) => {
      setPostData(querySnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })))
    },
    logPostsError,
  )
}

/**
 * 特定カテゴリの古い投稿を取得
 * @returns postData
 */
export const useGetCategoryOldPosts = async (setPostData, postCategory: string): Promise<void> => {
  const categoryPosts = query(postsRef, where('category', '==', postCategory), orderBy('timestamp'))

  onSnapshot(
    categoryPosts,
    (querySnapshot) => {
      setPostData(querySnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })))
    },
    logPostsError,
  )
}

/**
 * 特定カテゴリのいいね順の投稿を取得
 * @returns postData
 */
export const useGetCategoryLikePosts = async (setPostData, postCategory: string): Promise<void> => {
  const categoryPosts = query(
    postsRef,
    where('category', '==', postCategory),
    orderBy('likes', 'desc'),
  )

  onSnapshot(
    categoryPosts,
    (querySnapshot) => {
      setPostData(querySnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })))
    },
    logPostsError,
  )
}
