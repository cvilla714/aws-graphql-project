const typeDefs = `#graphql
  type User {
    id: ID!
    username: String!
    email: String!
  }

  type Image {
    id: ID!
    url: String!
  }

  type AuthPayload {
    token: String!
  }

  type UploadResponse {
    url: String!
    message: String!
  }

  type Query {
    "The user who is signed in"
    me: User
    "The images of the user who is signed in, newest first"
    myImages: [Image!]!
  }

  type Mutation {
    addUser(username: String!, email: String!, password: String!): User
    login(username: String!, password: String!): AuthPayload
    "Uploads an image sent as base64"
    uploadImage(file: String!): UploadResponse!
  }
`;

module.exports = typeDefs;
