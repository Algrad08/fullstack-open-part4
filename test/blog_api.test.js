const { test, after, beforeEach, describe, before } = require('node:test')
const assert = require('node:assert')
const mongoose = require('mongoose')
const supertest = require('supertest')
const bcrypt = require('bcrypt')
const app = require('../app')
const helper = require('./test_helper')
const Blog = require('../models/blog')
const User = require('../models/user')

const api = supertest(app)

beforeEach(async () => {
    await Blog.deleteMany({})
    await Blog.insertMany(helper.initialBlogs)
    await User.deleteMany({})

    const passwordHash = await bcrypt.hash('secret', 10)
    const user = new User({ username: 'root', passwordHash})
    await user.save()
})

describe('when init some blogs are added', () => {
    test('blogs are returned as json', async () => {
        await api
            .get('/api/blogs')
            .expect(200)
            .expect('Content-Type', /application\/json/)
    })

    test('all blogs are returned', async () => {
        const response = await api.get('/api/blogs')

        assert.strictEqual(response.body.length, helper.initialBlogs.length)
    })

    test('blogs post have id and not _id', async () => {
        const response = await api.get('/api/blogs')
        const blogs = response.body
        blogs.forEach(blog => {
            assert.strictEqual(typeof blog.id, 'string')
            assert.strictEqual(blog._id, undefined)
        })
    })

    describe('added new blogs', () => {
        test('login correctly', async () => {
            await api
                .post('/api/login')
                .send({ username: 'root', password: 'secret' })
                .expect(200)
                .expect('Content-Type', /application\/json/)
        })

        test('add new post correctly', async () => {
            const userId = await helper.firtUserId()
            const token = await helper.loginUser()
            
            const newBlog = {
                title: "First class tests",
                author: "Robert C. Martin",
                url: "http://blog.cleancoder.com/uncle-bob/2017/05/05/TestDefinitions.htmll",
                likes: 10,
                userId: userId,
            }
            
            await api
                .post('/api/blogs')
                .set('Authorization', `Bearer ${token}`)
                .send(newBlog)
                .expect(201)
                .expect('Content-Type', /application\/json/)

            const blogs = await helper.blogsInDb()
            const title = blogs.map(blog => blog.title)

            assert.strictEqual(blogs.length, helper.initialBlogs.length + 1)
            assert(title.includes('First class tests'))
        })

        test('if likes is not defined return 0', async () => {
            const userId = await helper.firtUserId()
            const token = await helper.loginUser()
            const newBlog = {
                title: "TDD harms architecture",
                author: "Robert C. Martin",
                url: "http://blog.cleancoder.com/uncle-bob/2017/03/03/TDD-Harms-Architecture.html",
                userId: userId
            }

            await api
                .post('/api/blogs')
                .set('Authorization', `Bearer ${token}`)
                .send(newBlog)
                .expect(201)
                .expect('Content-Type', /application\/json/)
            
            const blogs = await helper.blogsInDb()
            const lastPost = blogs.pop()
            assert.deepStrictEqual(lastPost.likes, 0)
        })

        test('if title or url are not defined, blog is not added', async () => {
            const userId = await helper.firtUserId()
            const token = await helper.loginUser()
            const newBlog = {
                author: "Robert C. Martin",
                userId: userId,
            }

            await api
                .post('/api/blogs')
                .set('Authorization', `Bearer ${token}`)
                .send(newBlog)
                .expect(400)

            const blogs = await helper.blogsInDb()

            assert.strictEqual(blogs.length, helper.initialBlogs.length)
        })

        test('if token is not provided, blog is not added', async () => {
            const userId = await helper.firtUserId()
            const newBlog = {
                title: "TDD harms architecture",
                author: "Robert C. Martin",
                url: "http://blog.cleancoder.com/uncle-bob/2017/03/03/TDD-Harms-Architecture.html",
                userId: userId
            }
            await api
                .post('/api/blogs')
                .send(newBlog)
                .expect(401)
            
                const blogs = await helper.blogsInDb()
                assert.strictEqual(blogs.length, helper.initialBlogs.length)
        })
    })

    test('delete a blog with status 204', async () => {
        const userId = await helper.firtUserId()
        const token = await helper.loginUser()
        
        const newBlog = ({
                title: "TDD harms architecture",
                author: "Robert C. Martin",
                url: "http://blog.cleancoder.com/uncle-bob/2017/03/03/TDD-Harms-Architecture.html",
                userId: userId,
            })

        await api
            .post('/api/blogs')
            .set('Authorization', `Bearer ${token}`)
            .send(newBlog)

        const blogsBeforeDelete = await helper.blogsInDb()
        const blogToDelete = blogsBeforeDelete[blogsBeforeDelete.length - 1]

        await api
            .delete(`/api/blogs/${blogToDelete.id}`)
            .set('Authorization', `Bearer ${token}`)
            .expect(204)

        const blogsAtEnd = await helper.blogsInDb()
        assert.strictEqual(blogsAtEnd.length, blogsBeforeDelete.length - 1)
        const content = blogsAtEnd.map(blog => blog.title)
        assert(!content.includes(blogToDelete.title))
    })

    test('update a blog', async () => {
        const allBlogs = await helper.blogsInDb()
        const blogToUpdate = allBlogs[0]
        const updatedBlog = {
            likes: 10
        }

        await api
            .put(`/api/blogs/${blogToUpdate.id}`)
            .send(updatedBlog)

        const blogsAtEnd = await helper.blogsInDb()
        const likes = blogsAtEnd.map(blog => blog.likes)
        assert.deepStrictEqual(likes[0], updatedBlog.likes)
    })
})

describe('user blogs test', () => {
    test('creation user successfull', async () => {
        const usersAtStart = await helper.usersInDb()

        const newUser = {
            username: "Algrad08",
            name: "Alex Guzman",
            password: "wololo",
        }

        await api
            .post('/api/users')
            .send(newUser)
            .expect(201)
            .expect('Content-Type', /application\/json/)
        const usersAtEnd = await helper.usersInDb()
        assert.strictEqual(usersAtEnd.length, usersAtStart.length + 1)

        const usernames = usersAtEnd.map(user => user.username)
        assert(usernames.includes(newUser.username))
    })

    test('creation fails if username exist in DB', async () => {
        const usersAtStart = await helper.usersInDb()

        const newUser = {
            username: 'root',
            name: 'SuperRoot',
            password: 'monksAreOp',
        }

        const result = await api 
            .post('/api/users')
            .send(newUser)
            .expect(400)
            .expect('Content-Type', /application\/json/)
        
        const usersAtEnd = await helper.usersInDb()

        assert(result.body.error.includes('expected `username` to be unique'))
        assert.strictEqual(usersAtEnd.length, usersAtStart.length)
    })

    test('creation fails if username or password are short', async () => {
        const usersAtStart = await helper.usersInDb()

        const newUser = {
            username: 'cookies',
            user: 'Bruno',
            password: 'b1'
        }

        const result = await api
            .post('/api/users')
            .send(newUser)
            .expect(400)
            .expect('Content-Type', /application\/json/)

        const usersAtEnd = await helper.usersInDb()

        assert(result.body.error.includes('is shorter than the minimum allowed length'))
        assert.strictEqual(usersAtEnd.length, usersAtStart.length)
    })
})

after(async () => {
    await mongoose.connection.close()
})