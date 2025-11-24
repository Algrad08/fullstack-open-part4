const dummy = (blogs) => {
    return 1
}

const totalLikes = (blogs) => {
    const reducer = (acc, sum) => {
        return acc + sum
    }
    const likes = blogs.map( blog => {
        return blog.likes
    })
    
    return blogs.length === 0
        ? 0
        : likes.reduce(reducer, 0)
}

const favoriteBlog = (blogs) => {
    const likes = blogs.map(blog => {
        return blog.likes
    })
    const maxLikes = Math.max(...likes)
    const mostLiked = Array(blogs.find(blog => blog.likes === maxLikes)).map(blog => {
        return  {
            title: blog.title,
            author: blog.author,
            likes: blog.likes,
        }})
    return mostLiked
}

const mostBlogs = (blogs) => {
    const authors = blogs.map(blog => {
        return blog.author
    })
    const authorCount = {}
    let maxBlog = 0
    let maxAuthor = ''

    authors.forEach(i => {
        authorCount[i] = (authorCount[i] || 0) + 1
    })

    for(const [author, blogs] of Object.entries(authorCount)){
        if(blogs > maxBlog){
            maxAuthor = author
            maxBlog = blogs
        }
    }
    return {author: maxAuthor, blogs: maxBlog}
}

const mostLikes = (blogs) => {
    let maxLikes = 0
    let maxAuthor = ''
    const likesCount = blogs.reduce((acc, i) => {
        const author = i.author
        if(!acc[author]){
            acc[author] = []
        }
        acc[author].push(i.likes)
        return acc
    }, {})

    for(const [author, likes] of Object.entries(likesCount)){
        const sumOfLikes = likes.reduce((acc, i) => i + acc, 0)
        if(sumOfLikes > maxLikes){
            maxAuthor = author
            maxLikes = sumOfLikes
        }
    }
    return {
        author: maxAuthor,
        likes: maxLikes
    }
}

module.exports = {
    dummy,
    totalLikes,
    favoriteBlog,
    mostBlogs,
    mostLikes
}