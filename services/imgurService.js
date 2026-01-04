import axios from 'axios';

class ImgurService {
  constructor() {
    this.clientId = process.env.IMGUR_CLIENT_ID;
    this.baseURL = 'https://api.imgur.com/3';
  }

  async uploadImage(base64Image) {
    try {
      if (!this.clientId) {
        throw new Error('IMGUR_CLIENT_ID is not configured');
      }

      const response = await axios.post(
        `${this.baseURL}/image`,
        {
          image: base64Image,
          type: 'base64'
        },
        {
          headers: {
            'Authorization': `Client-ID ${this.clientId}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success && response.data.data) {
        return response.data.data.link; // Direct image URL
      } else {
        throw new Error('Imgur upload failed: ' + JSON.stringify(response.data));
      }
    } catch (error) {
      console.error('Imgur upload error:', error.response?.data || error.message);
      throw new Error(`Failed to upload image to Imgur: ${error.message}`);
    }
  }

  async uploadMultipleImages(base64Images) {
    try {
      const uploadPromises = base64Images.map(image => this.uploadImage(image));
      const urls = await Promise.all(uploadPromises);
      return urls;
    } catch (error) {
      console.error('Multiple image upload error:', error);
      throw error;
    }
  }
}

export default new ImgurService();

